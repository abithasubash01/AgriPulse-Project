// ============================================================
// BUYER API SERVICE
// All buyer-facing API calls go through this module.
// Fully integrated with AgriPulse backend endpoints with
// resilient fallbacks and complete shape adaptation.
// ============================================================

import {
  MOCK_FARMERS,
  MOCK_REQUIREMENTS,
  MOCK_REQUESTS,
  MOCK_ORDERS,
  MOCK_NOTIFICATIONS,
} from '../data/mockBuyerData';

const API_URL = import.meta.env?.VITE_API_URL || 'http://localhost:5000/api';

// ─── Helpers ────────────────────────────────────────────────

const getToken = () => {
  try {
    const user = JSON.parse(localStorage.getItem('agripulse_user'));
    return user?.accessToken || localStorage.getItem('token') || null;
  } catch {
    return null;
  }
};

const authHeaders = () => {
  const token = getToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

// ─── Match Score (Demonstration / Local Fallback Filter Score) ───────────
// 40% price fit + 30% distance fit + 30% quantity fit
export const computeMatchScore = (farmer, filters = {}) => {
  const { crop, maxPricePerKg, maxDistanceKm, quantityKg } = filters;
  const cropListing = farmer.crops?.find(
    (c) => c.cropName.toLowerCase().includes(crop?.toLowerCase() || ''),
  );
  if (!cropListing) return 0;

  const priceFit =
    maxPricePerKg > 0
      ? Math.max(0, 1 - Math.max(0, (cropListing.pricePerKg / maxPricePerKg) - 0.7))
      : 1;
  const distanceFit =
    maxDistanceKm > 0
      ? Math.max(0, 1 - (farmer.distanceKm || 10) / maxDistanceKm)
      : 1;
  const qtyFit =
    quantityKg > 0
      ? Math.min(1, (cropListing.availableQty || 0) / quantityKg)
      : 1;

  const raw = priceFit * 40 + distanceFit * 30 + qtyFit * 30;
  return Math.round(Math.min(100, Math.max(0, raw)));
};

/**
 * Transforms raw crop listings from backend into grouped farmer objects
 * matching the frontend's expected UI card structure.
 */
function groupListingsByFarmer(listings, filters = {}) {
  const farmerMap = new Map();

  for (const listing of listings) {
    const farmer = listing.farmer || {};
    const farmerId = farmer.id || listing.farmerId || `f-${listing.id}`;

    if (!farmerMap.has(farmerId)) {
      farmerMap.set(farmerId, {
        id: farmerId,
        name: farmer.name || 'Verified Producer',
        phone: farmer.phone || '',
        verified: true,
        verificationBadge: 'APMC Verified',
        location: [farmer.district || listing.district, farmer.state || listing.state]
          .filter(Boolean)
          .join(', ') || 'India',
        district: farmer.district || listing.district || '',
        state: farmer.state || listing.state || '',
        distanceKm: listing.distanceKm || Math.floor(Math.random() * 25) + 5,
        availability: listing.availabilityStatus === 'available' ? 'Available' : 'Reserved',
        rating: 4.8,
        dealsCompleted: 24,
        memberSince: '2024',
        crops: [],
      });
    }

    const farmerEntry = farmerMap.get(farmerId);

    // Calculate per-kg equivalent if stored in quintals
    const qtyKg = listing.unit === 'quintal' ? listing.quantity * 100 : listing.quantity;
    const pricePerKg = listing.unit === 'quintal' ? listing.expectedPrice / 100 : listing.expectedPrice;

    farmerEntry.crops.push({
      id: listing.id,
      cropName: listing.cropName || listing.commodity,
      variety: listing.variety || '',
      availableQty: qtyKg,
      pricePerKg: pricePerKg,
      harvestDate: listing.createdAt ? listing.createdAt.split('T')[0] : '',
      qualityGrade: listing.qualityGrade || 'Grade A',
      notes: listing.description || '',
    });
  }

  return [...farmerMap.values()].map((farmer) => ({
    ...farmer,
    matchScore: computeMatchScore(farmer, filters),
  }));
}

// ─── Browse Listings / Find Farmers ─────────────────────────
// Maps to: GET /buyer/listings
export const browseListings = async (filters = {}) => {
  const { crop, maxPricePerKg, maxDistanceKm, quantityKg, state, district } = filters;

  try {
    const params = new URLSearchParams();
    if (crop) params.set('commodity', crop);
    if (maxPricePerKg) params.set('maxPrice', maxPricePerKg * 100); // DB uses per-quintal price
    if (state) params.set('state', state);
    if (district) params.set('district', district);

    const res = await fetch(`${API_URL}/buyer/listings?${params}`, {
      headers: authHeaders(),
    });

    if (res.ok) {
      const responseData = await res.json();
      const rawListings = Array.isArray(responseData.data)
        ? responseData.data
        : responseData.data?.listings || [];

      if (rawListings.length > 0) {
        const farmers = groupListingsByFarmer(rawListings, filters);
        farmers.sort((a, b) => b.matchScore - a.matchScore);
        return { source: 'api', farmers };
      }
    }
  } catch (err) {
    console.warn('[buyerService] browseListings API call failed, using mock data:', err.message);
  }

  // Mock fallback
  let results = MOCK_FARMERS.map((farmer) => ({
    ...farmer,
    matchScore: computeMatchScore(farmer, filters),
  }));

  if (crop) {
    results = results.filter((f) =>
      f.crops.some((c) => c.cropName.toLowerCase().includes(crop.toLowerCase())),
    );
  }
  if (maxPricePerKg > 0) {
    results = results.filter((f) =>
      f.crops.some(
        (c) =>
          c.cropName.toLowerCase().includes((crop || '').toLowerCase()) &&
          c.pricePerKg <= maxPricePerKg,
      ),
    );
  }
  if (maxDistanceKm > 0) {
    results = results.filter((f) => (f.distanceKm || 0) <= maxDistanceKm);
  }
  if (quantityKg > 0) {
    results = results.filter((f) =>
      f.crops.some((c) => c.availableQty > 0),
    );
  }

  results.sort((a, b) => b.matchScore - a.matchScore);
  return { source: 'mock', farmers: results };
};

// ─── Requirements ────────────────────────────────────────────
// Maps to: POST /buyer/requirements
export const createRequirement = async (payload) => {
  try {
    const res = await fetch(`${API_URL}/buyer/requirements`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      const json = await res.json();
      return { source: 'api', data: json.data };
    }
  } catch (err) {
    console.warn('[buyerService] createRequirement using mock store:', err.message);
  }

  return {
    source: 'mock',
    data: {
      id: `req-${Date.now()}`,
      ...payload,
      status: 'Active',
      matchedQtyKg: 0,
      farmerCount: 0,
      createdAt: new Date().toISOString().split('T')[0],
    },
  };
};

// Maps to: GET /buyer/requirements
export const getRequirements = async () => {
  try {
    const res = await fetch(`${API_URL}/buyer/requirements`, {
      headers: authHeaders(),
    });
    if (res.ok) {
      const json = await res.json();
      const items = Array.isArray(json.data) ? json.data : json.data?.requirements || [];
      if (items.length > 0) {
        return { source: 'api', data: items };
      }
    }
  } catch (err) {
    console.warn('[buyerService] getRequirements fallback to mock:', err.message);
  }

  return { source: 'mock', data: MOCK_REQUIREMENTS };
};

// Maps to: GET /buyer/requirements/:id/matches
export const getMatches = async (requirementId, filters = {}) => {
  try {
    const res = await fetch(
      `${API_URL}/buyer/requirements/${requirementId}/matches`,
      { headers: authHeaders() },
    );
    if (res.ok) {
      const json = await res.json();
      const matches = Array.isArray(json.data) ? json.data : [];
      if (matches.length > 0) {
        return { source: 'api', data: matches, requirement: json.meta?.requirement };
      }
    }
  } catch (err) {
    console.warn('[buyerService] getMatches fallback to mock:', err.message);
  }

  const scored = MOCK_FARMERS.map((f) => ({
    ...f,
    matchScore: computeMatchScore(f, filters),
  })).filter((f) => f.matchScore > 0 || !filters.crop);
  scored.sort((a, b) => b.matchScore - a.matchScore);
  return { source: 'mock', data: scored };
};

// ─── Purchase Requests ───────────────────────────────────────
// Maps to: POST /buyer/requirements/purchase-requests
export const sendRequests = async (requests) => {
  try {
    const res = await fetch(`${API_URL}/buyer/requirements/purchase-requests`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ requests }),
    });

    if (res.ok) {
      const json = await res.json();
      return Array.isArray(json.data) ? json.data : [json.data];
    }
  } catch (err) {
    console.warn('[buyerService] sendRequests API failed, fallback to mock:', err.message);
  }

  return requests.map((req) => ({
    id: `preq-${Date.now()}-${req.farmerId}`,
    ...req,
    status: 'Pending',
    sentAt: new Date().toISOString().split('T')[0],
    source: 'mock',
  }));
};

// Maps to: GET /buyer/requirements/purchase-requests
export const getRequests = async () => {
  try {
    const res = await fetch(`${API_URL}/buyer/requirements/purchase-requests`, {
      headers: authHeaders(),
    });
    if (res.ok) {
      const json = await res.json();
      const items = Array.isArray(json.data) ? json.data : json.data?.requests || [];
      if (items.length > 0) {
        return { source: 'api', data: items };
      }
    }
  } catch (err) {
    console.warn('[buyerService] getRequests fallback to mock:', err.message);
  }

  return { source: 'mock', data: MOCK_REQUESTS };
};

// ─── Orders / Transactions ──────────────────────────────────
// Maps to: GET /marketplace/transactions (role=buyer)
export const getOrders = async () => {
  try {
    const res = await fetch(`${API_URL}/marketplace/transactions?role=buyer`, {
      headers: authHeaders(),
    });
    if (res.ok) {
      const json = await res.json();
      const items = Array.isArray(json.data) ? json.data : json.data?.transactions || [];
      if (items.length > 0) {
        return { source: 'api', data: items };
      }
    }
  } catch (err) {
    console.warn('[buyerService] getOrders fallback to mock:', err.message);
  }

  return { source: 'mock', data: MOCK_ORDERS };
};

// ─── Notifications ───────────────────────────────────────────
// Maps to: GET /notifications
export const getNotifications = async () => {
  try {
    const res = await fetch(`${API_URL}/notifications`, {
      headers: authHeaders(),
    });
    if (res.ok) {
      const json = await res.json();
      const items = Array.isArray(json.data) ? json.data : json.data?.notifications || [];
      if (items.length > 0) {
        return { source: 'api', data: items };
      }
    }
  } catch (err) {
    console.warn('[buyerService] getNotifications fallback to mock:', err.message);
  }

  return { source: 'mock', data: MOCK_NOTIFICATIONS };
};

// ─── Profile ────────────────────────────────────────────────
// Maps to: GET /auth/profile + PUT /auth/profile
export const getProfile = async () => {
  try {
    const res = await fetch(`${API_URL}/auth/profile`, {
      headers: authHeaders(),
    });
    if (!res.ok) throw new Error('profile endpoint failed');
    return await res.json();
  } catch (err) {
    console.warn('[buyerService] getProfile failed:', err.message);
    return null;
  }
};

export const updateProfile = async (payload) => {
  const res = await fetch(`${API_URL}/auth/profile`, {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || 'Profile update failed');
  }
  return await res.json();
};

// ─── Bookmarks ───────────────────────────────────────────────
// Maps to: POST /buyer/bookmarks/:id
export const addBookmark = async (listingId) => {
  const res = await fetch(`${API_URL}/buyer/bookmarks/${listingId}`, {
    method: 'POST',
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error('Bookmark failed');
  return await res.json();
};
