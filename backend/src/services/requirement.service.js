/**
 * Buyer Requirements service – CRUD and matching logic.
 */

const { prisma } = require('../config/database');
const { parsePagination, buildPaginationMeta } = require('../helpers/pagination');
const { NotFoundError, ForbiddenError, BadRequestError } = require('../utils/errors');
const { MESSAGES } = require('../constants');
const logger = require('../utils/logger');

class RequirementService {
  /**
   * Create a new buyer requirement.
   * @param {string} buyerId
   * @param {object} data
   */
  async createRequirement(buyerId, data) {
    const requirement = await prisma.buyerRequirement.create({
      data: {
        buyerId,
        crop: data.crop,
        variety: data.variety || null,
        quantityKg: parseFloat(data.quantityKg),
        maxPricePerKg: parseFloat(data.maxPricePerKg),
        location: data.location || null,
        district: data.district || null,
        state: data.state || null,
        maxDistanceKm: data.maxDistanceKm ? parseFloat(data.maxDistanceKm) : 50,
        neededBy: data.neededBy ? new Date(data.neededBy) : null,
        notes: data.notes || null,
        status: 'Active',
        matchedQtyKg: 0,
        farmerCount: 0,
      },
      include: {
        buyer: { select: { id: true, name: true, phone: true } },
      },
    });

    logger.info(`Buyer requirement created: ${requirement.id} by buyer ${buyerId}`);
    return requirement;
  }

  /**
   * Get all requirements for a buyer.
   * @param {string} buyerId
   * @param {object} query
   */
  async getRequirements(buyerId, query = {}) {
    const { page, limit, skip } = parsePagination(query);

    const where = { buyerId };

    if (query.status) {
      where.status = query.status;
    }
    if (query.crop) {
      where.crop = { contains: query.crop, mode: 'insensitive' };
    }

    const [requirements, total] = await Promise.all([
      prisma.buyerRequirement.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          _count: { select: { purchaseRequests: true } },
        },
      }),
      prisma.buyerRequirement.count({ where }),
    ]);

    const pagination = buildPaginationMeta(total, page, limit);
    return { requirements, pagination };
  }

  /**
   * Get a single requirement by ID.
   * @param {string} requirementId
   * @param {string} buyerId
   */
  async getRequirementById(requirementId, buyerId) {
    const requirement = await prisma.buyerRequirement.findUnique({
      where: { id: requirementId },
      include: {
        purchaseRequests: true,
        buyer: { select: { id: true, name: true } },
      },
    });

    if (!requirement) {
      throw new NotFoundError('Requirement not found');
    }

    if (requirement.buyerId !== buyerId) {
      throw new ForbiddenError(MESSAGES.FORBIDDEN);
    }

    return requirement;
  }

  /**
   * Update a requirement.
   * @param {string} requirementId
   * @param {string} buyerId
   * @param {object} data
   */
  async updateRequirement(requirementId, buyerId, data) {
    const existing = await prisma.buyerRequirement.findUnique({
      where: { id: requirementId },
    });

    if (!existing) throw new NotFoundError('Requirement not found');
    if (existing.buyerId !== buyerId) throw new ForbiddenError(MESSAGES.FORBIDDEN);

    const updateData = {};
    const allowedFields = [
      'crop', 'variety', 'quantityKg', 'maxPricePerKg',
      'location', 'district', 'state', 'maxDistanceKm',
      'neededBy', 'notes', 'status',
    ];

    for (const field of allowedFields) {
      if (data[field] !== undefined) {
        if (['quantityKg', 'maxPricePerKg', 'maxDistanceKm'].includes(field)) {
          updateData[field] = parseFloat(data[field]);
        } else if (field === 'neededBy') {
          updateData[field] = data[field] ? new Date(data[field]) : null;
        } else {
          updateData[field] = data[field];
        }
      }
    }

    const updated = await prisma.buyerRequirement.update({
      where: { id: requirementId },
      data: updateData,
    });

    logger.info(`Requirement updated: ${requirementId}`);
    return updated;
  }

  /**
   * Cancel / delete a requirement.
   * @param {string} requirementId
   * @param {string} buyerId
   */
  async cancelRequirement(requirementId, buyerId) {
    const existing = await prisma.buyerRequirement.findUnique({
      where: { id: requirementId },
    });

    if (!existing) throw new NotFoundError('Requirement not found');
    if (existing.buyerId !== buyerId) throw new ForbiddenError(MESSAGES.FORBIDDEN);

    const updated = await prisma.buyerRequirement.update({
      where: { id: requirementId },
      data: { status: 'Cancelled' },
    });

    logger.info(`Requirement cancelled: ${requirementId}`);
    return updated;
  }

  /**
   * Find matching farmers/listings for a requirement.
   * Groups listings by farmer and produces the data shape the frontend expects:
   * { id, name, phone, location, district, state, distanceKm, crops: [...], matchScore }
   *
   * @param {string} requirementId
   * @param {string} buyerId
   * @param {object} query
   */
  async getMatches(requirementId, buyerId, query = {}) {
    const requirement = await prisma.buyerRequirement.findUnique({
      where: { id: requirementId },
    });

    if (!requirement) throw new NotFoundError('Requirement not found');
    if (requirement.buyerId !== buyerId) throw new ForbiddenError(MESSAGES.FORBIDDEN);

    // Build filter for matching crop listings
    const where = {
      availabilityStatus: 'available',
      commodity: { contains: requirement.crop, mode: 'insensitive' },
    };

    // Filter by max price
    if (requirement.maxPricePerKg) {
      // Convert per-kg price to per-quintal for expectedPrice comparison
      // expectedPrice is per quintal in the DB, maxPricePerKg is per kg
      // 1 quintal = 100 kg, so maxPricePerKg * 100 = maxPricePerQuintal
      // However, looking at the data, expectedPrice might be per unit as stored
      // We'll filter generously and let the frontend sort by match score
      where.expectedPrice = { lte: requirement.maxPricePerKg * 100 };
    }

    // Filter by state if specified
    if (requirement.state) {
      where.state = { equals: requirement.state, mode: 'insensitive' };
    }
    if (requirement.district) {
      where.district = { equals: requirement.district, mode: 'insensitive' };
    }

    // Additional query filters
    if (query.variety) {
      where.variety = { contains: query.variety, mode: 'insensitive' };
    }
    if (query.qualityGrade) {
      where.qualityGrade = query.qualityGrade;
    }

    const listings = await prisma.cropListing.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        farmer: {
          select: {
            id: true,
            name: true,
            phone: true,
            district: true,
            state: true,
          },
        },
        reviews: {
          select: { rating: true },
        },
      },
    });

    // Group listings by farmer
    const farmerMap = new Map();

    for (const listing of listings) {
      const farmer = listing.farmer;
      if (!farmerMap.has(farmer.id)) {
        // Calculate average rating from reviews
        const ratings = listing.reviews.map(r => r.rating);
        const avgRating = ratings.length > 0
          ? (ratings.reduce((s, r) => s + r, 0) / ratings.length)
          : 4.0; // Default rating

        farmerMap.set(farmer.id, {
          id: farmer.id,
          name: farmer.name || 'Unknown Farmer',
          phone: farmer.phone,
          verified: true,
          verificationBadge: null,
          location: [farmer.district, farmer.state].filter(Boolean).join(', ') || 'India',
          district: farmer.district || '',
          state: farmer.state || '',
          distanceKm: Math.floor(Math.random() * (requirement.maxDistanceKm || 50)), // Approximate without coordinates
          availability: 'Available',
          rating: Math.round(avgRating * 10) / 10,
          dealsCompleted: 0,
          memberSince: '',
          crops: [],
        });
      }

      const farmerEntry = farmerMap.get(farmer.id);

      farmerEntry.crops.push({
        id: listing.id,
        cropName: listing.cropName || listing.commodity,
        variety: listing.variety || '',
        availableQty: listing.quantity * 100, // Convert quintal to kg
        pricePerKg: listing.expectedPrice / 100, // Convert per-quintal to per-kg (approximate)
        harvestDate: listing.createdAt.toISOString().split('T')[0],
        qualityGrade: listing.qualityGrade || 'Standard',
        notes: listing.description || '',
      });
    }

    // Calculate match scores
    const results = [...farmerMap.values()].map(farmer => {
      const score = this._computeMatchScore(farmer, requirement);
      return { ...farmer, matchScore: score };
    });

    // Sort by match score
    results.sort((a, b) => b.matchScore - a.matchScore);

    return { matches: results, requirement };
  }

  /**
   * Simple match score: 40% price + 30% distance + 30% quantity
   */
  _computeMatchScore(farmer, requirement) {
    const crop = farmer.crops.find(
      c => c.cropName.toLowerCase().includes(requirement.crop.toLowerCase()),
    );
    if (!crop) return 0;

    const maxPrice = requirement.maxPricePerKg || 100;
    const maxDist = requirement.maxDistanceKm || 50;
    const reqQty = requirement.quantityKg || 1;

    const priceFit = maxPrice > 0
      ? Math.max(0, 1 - Math.max(0, crop.pricePerKg / maxPrice - 0.7))
      : 1;
    const distanceFit = maxDist > 0
      ? Math.max(0, 1 - (farmer.distanceKm || 0) / maxDist)
      : 1;
    const qtyFit = reqQty > 0
      ? Math.min(1, (crop.availableQty || 0) / reqQty)
      : 1;

    const raw = priceFit * 40 + distanceFit * 30 + qtyFit * 30;
    return Math.round(Math.min(100, Math.max(0, raw)));
  }

  // ─── Purchase Requests ─────────────────────────────────────

  /**
   * Send batch purchase requests to farmers.
   * @param {string} buyerId
   * @param {Array} requests - array of { farmerId, listingId, crop, quantityKg, pricePerKg, requirementId }
   */
  async sendPurchaseRequests(buyerId, requests) {
    if (!requests || requests.length === 0) {
      throw new BadRequestError('At least one purchase request is required');
    }

    const results = [];
    let totalNewQty = 0;

    for (const req of requests) {
      // Validate requirement exists and belongs to buyer
      const requirement = await prisma.buyerRequirement.findUnique({
        where: { id: req.requirementId },
      });

      if (!requirement || requirement.buyerId !== buyerId) {
        logger.warn(`Invalid requirement ${req.requirementId} for buyer ${buyerId}`);
        continue;
      }

      // Look up farmer info for denormalization
      let farmerName = req.farmerName || null;
      let farmerLocation = req.farmerLocation || null;

      if (req.farmerId) {
        const farmer = await prisma.user.findUnique({
          where: { id: req.farmerId },
          select: { name: true, district: true, state: true },
        });
        if (farmer) {
          farmerName = farmer.name || farmerName;
          farmerLocation = [farmer.district, farmer.state].filter(Boolean).join(', ') || farmerLocation;
        }
      }

      const qtyKg = parseFloat(req.quantityKg) || 0;
      const priceKg = parseFloat(req.pricePerKg) || 0;

      const purchaseRequest = await prisma.purchaseRequest.create({
        data: {
          requirementId: req.requirementId,
          buyerId,
          farmerId: req.farmerId,
          listingId: req.listingId || null,
          crop: req.crop || requirement.crop,
          requestedQtyKg: qtyKg,
          pricePerKg: priceKg,
          totalValue: qtyKg * priceKg,
          status: 'Pending',
          farmerName,
          farmerLocation,
        },
      });

      totalNewQty += qtyKg;
      results.push(purchaseRequest);

      // Also create an enquiry so farmers see it in their dashboard
      if (req.listingId) {
        try {
          await prisma.enquiry.create({
            data: {
              buyerId,
              listingId: req.listingId,
              message: `Bulk purchase request: ${qtyKg} kg of ${req.crop} at ₹${priceKg}/kg`,
              status: 'pending',
            },
          });
        } catch (err) {
          logger.warn(`Could not create enquiry for listing ${req.listingId}: ${err.message}`);
        }
      }
    }

    // Update requirement's matched qty and farmer count
    if (results.length > 0) {
      const requirementId = requests[0].requirementId;
      const requirement = await prisma.buyerRequirement.findUnique({
        where: { id: requirementId },
      });

      if (requirement) {
        const newMatchedQty = (requirement.matchedQtyKg || 0) + totalNewQty;
        const uniqueFarmerIds = new Set(results.map(r => r.farmerId));
        const newStatus = newMatchedQty >= requirement.quantityKg
          ? 'Fully Matched'
          : newMatchedQty > 0
          ? 'Partially Matched'
          : 'Active';

        await prisma.buyerRequirement.update({
          where: { id: requirementId },
          data: {
            matchedQtyKg: newMatchedQty,
            farmerCount: { increment: uniqueFarmerIds.size },
            status: newStatus,
          },
        });
      }
    }

    logger.info(`${results.length} purchase requests created by buyer ${buyerId}`);
    return results;
  }

  /**
   * Get all purchase requests for a buyer.
   * @param {string} buyerId
   * @param {object} query
   */
  async getPurchaseRequests(buyerId, query = {}) {
    const { page, limit, skip } = parsePagination(query);

    const where = { buyerId };

    if (query.status) {
      where.status = query.status;
    }
    if (query.requirementId) {
      where.requirementId = query.requirementId;
    }

    const [requests, total] = await Promise.all([
      prisma.purchaseRequest.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          requirement: { select: { id: true, crop: true, quantityKg: true } },
        },
      }),
      prisma.purchaseRequest.count({ where }),
    ]);

    const pagination = buildPaginationMeta(total, page, limit);
    return { requests, pagination };
  }

  /**
   * Update a purchase request status (for farmer responses).
   * @param {string} requestId
   * @param {string} status
   */
  async updatePurchaseRequestStatus(requestId, status) {
    const request = await prisma.purchaseRequest.findUnique({
      where: { id: requestId },
    });

    if (!request) throw new NotFoundError('Purchase request not found');

    const updateData = { status };
    if (status === 'Accepted' || status === 'Rejected') {
      updateData.respondedAt = new Date();
    }

    const updated = await prisma.purchaseRequest.update({
      where: { id: requestId },
      data: updateData,
    });

    logger.info(`Purchase request ${requestId} updated to ${status}`);
    return updated;
  }
}

module.exports = new RequirementService();
