// ============================================================
// FARMER API SERVICE
// All farmer-facing API calls go through this module.
// ============================================================

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const getToken = () => {
  try {
    const user = JSON.parse(localStorage.getItem('agripulse_user'));
    return user?.accessToken || null;
  } catch {
    return null;
  }
};

// JSON headers — for endpoints that accept application/json
const authHeaders = () => ({
  'Content-Type': 'application/json',
  Authorization: `Bearer ${getToken()}`,
});

// Multipart headers — omit Content-Type so the browser sets the correct
// multipart/form-data boundary automatically when sending FormData.
const authHeadersMultipart = () => ({
  Authorization: `Bearer ${getToken()}`,
});

export const getFarmerDashboard = async () => {
  const res = await fetch(`${API_URL}/dashboard/farmer`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error('Failed to fetch farmer dashboard stats');
  return await res.json();
};

export const getFarmerCrops = async (query = {}) => {
  const params = new URLSearchParams();
  if (query.page) params.set('page', query.page);
  if (query.limit) params.set('limit', query.limit);
  if (query.status) params.set('status', query.status);
  if (query.search) params.set('search', query.search);

  const res = await fetch(`${API_URL}/farmer/crops?${params}`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error('Failed to fetch farmer crop listings');
  return await res.json();
};

/**
 * Create a crop listing.
 * Accepts an optional `imageFiles` array (File objects) to upload via Cloudinary.
 * Sends as multipart/form-data so the backend multer middleware can handle images.
 */
export const createCropListing = async (payload, imageFiles = []) => {
  const formData = new FormData();

  // Append all text fields
  Object.entries(payload).forEach(([key, value]) => {
    if (value !== null && value !== undefined && key !== 'photos') {
      formData.append(key, value);
    }
  });

  // Append image files under the field name the backend expects: 'images'
  imageFiles.forEach((file) => {
    formData.append('images', file);
  });

  const res = await fetch(`${API_URL}/farmer/crops`, {
    method: 'POST',
    headers: authHeadersMultipart(),   // no Content-Type — browser sets multipart boundary
    body: formData,
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || 'Failed to create crop listing');
  }
  return await res.json();
};

/**
 * Update a crop listing.
 * Accepts an optional `imageFiles` array (File objects) to add new images.
 */
export const updateCropListing = async (id, payload, imageFiles = []) => {
  const formData = new FormData();

  Object.entries(payload).forEach(([key, value]) => {
    if (value !== null && value !== undefined && key !== 'photos') {
      formData.append(key, value);
    }
  });

  imageFiles.forEach((file) => {
    formData.append('images', file);
  });

  const res = await fetch(`${API_URL}/farmer/crops/${id}`, {
    method: 'PUT',
    headers: authHeadersMultipart(),
    body: formData,
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || 'Failed to update crop listing');
  }
  return await res.json();
};

export const deleteCropListing = async (id) => {
  const res = await fetch(`${API_URL}/farmer/crops/${id}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error('Failed to delete crop listing');
  return await res.json();
};

export const getFarmerEnquiries = async (query = {}) => {
  const params = new URLSearchParams();
  if (query.page) params.set('page', query.page);
  if (query.limit) params.set('limit', query.limit);

  const res = await fetch(`${API_URL}/farmer/enquiries?${params}`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error('Failed to fetch farmer enquiries');
  return await res.json();
};

export const respondToEnquiry = async (id, status) => {
  const res = await fetch(`${API_URL}/farmer/enquiries/${id}`, {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify({ status }),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || 'Failed to update enquiry status');
  }
  return await res.json();
};

export const getFarmerTransactions = async (query = {}) => {
  const params = new URLSearchParams();
  params.set('role', 'farmer');
  if (query.status) params.set('status', query.status);
  if (query.page) params.set('page', query.page);
  if (query.limit) params.set('limit', query.limit);

  const res = await fetch(`${API_URL}/marketplace/transactions?${params}`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error('Failed to fetch farmer transactions');
  return await res.json();
};
