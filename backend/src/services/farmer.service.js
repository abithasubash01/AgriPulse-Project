/**
 * Farmer service – business logic for crop listing management.
 */

const { prisma } = require('../config/database');
const { uploadToCloudinary, deleteFromCloudinary } = require('../config/cloudinary');
const { NotFoundError, ForbiddenError } = require('../utils/errors');
const { MESSAGES } = require('../constants');
const { parsePagination, buildPaginationMeta } = require('../helpers/pagination');
const logger = require('../utils/logger');

class FarmerService {
  /**
   * Create a new crop listing.
   * @param {string} farmerId
   * @param {object} data – listing fields
   * @param {Array<Buffer>} imageBuffers – uploaded file buffers
   */
  async createCropListing(farmerId, data, imageBuffers = []) {
    // Upload images to Cloudinary
    const imageUrls = [];
    for (const buffer of imageBuffers) {
      const result = await uploadToCloudinary(buffer, {
        folder: 'agripulse/crops',
      });
      imageUrls.push(result.url);
    }

    const listing = await prisma.cropListing.create({
      data: {
        farmerId,
        cropName: data.cropName,
        commodity: data.commodity,
        variety: data.variety || null,
        quantity: parseFloat(data.quantity),
        unit: data.unit || 'quintal',
        qualityGrade: data.qualityGrade || null,
        expectedPrice: parseFloat(data.expectedPrice),
        description: data.description || null,
        farmLatitude: data.farmLatitude ? parseFloat(data.farmLatitude) : null,
        farmLongitude: data.farmLongitude ? parseFloat(data.farmLongitude) : null,
        district: data.district || null,
        state: data.state || null,
        images: imageUrls,
        availabilityStatus: 'available',
      },
      include: { farmer: { select: { id: true, name: true, phone: true, district: true, state: true } } },
    });

    logger.info(`Crop listing created: ${listing.id} by farmer ${farmerId}`);
    return listing;
  }

  /**
   * Get all crop listings for a farmer with pagination.
   * @param {string} farmerId
   * @param {object} query – { page, limit, status, search }
   */
  async getFarmerListings(farmerId, query) {
    const { page, limit, skip } = parsePagination(query);

    const where = { farmerId };

    if (query.status) {
      where.availabilityStatus = query.status;
    }
    if (query.search) {
      where.OR = [
        { cropName: { contains: query.search, mode: 'insensitive' } },
        { commodity: { contains: query.search, mode: 'insensitive' } },
        { variety: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [listings, total] = await Promise.all([
      prisma.cropListing.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { farmer: { select: { id: true, name: true, phone: true } } },
      }),
      prisma.cropListing.count({ where }),
    ]);

    const pagination = buildPaginationMeta(total, page, limit);
    return { listings, pagination };
  }

  /**
   * Get a single crop listing by ID.
   * @param {string} listingId
   */
  async getListingById(listingId) {
    const listing = await prisma.cropListing.findUnique({
      where: { id: listingId },
      include: {
        farmer: { select: { id: true, name: true, phone: true, district: true, state: true } },
        reviews: { include: { reviewer: { select: { id: true, name: true } } } },
      },
    });

    if (!listing) {
      throw new NotFoundError(MESSAGES.CROP_NOT_FOUND);
    }

    return listing;
  }

  /**
   * Update a crop listing.
   * @param {string} listingId
   * @param {string} farmerId – must match the listing's farmer
   * @param {object} data – fields to update
   * @param {Array<Buffer>} [imageBuffers] – new images to add
   */
  async updateCropListing(listingId, farmerId, data, imageBuffers = []) {
    const listing = await prisma.cropListing.findUnique({
      where: { id: listingId },
    });

    if (!listing) {
      throw new NotFoundError(MESSAGES.CROP_NOT_FOUND);
    }

    if (listing.farmerId !== farmerId) {
      throw new ForbiddenError(MESSAGES.FORBIDDEN);
    }

    // Upload new images if provided
    let images = listing.images;
    if (imageBuffers.length > 0) {
      const newUrls = [];
      for (const buffer of imageBuffers) {
        const result = await uploadToCloudinary(buffer, {
          folder: 'agripulse/crops',
        });
        newUrls.push(result.url);
      }
      images = [...images, ...newUrls];
    }

    const updateData = {};
    const allowedFields = [
      'cropName', 'commodity', 'variety', 'quantity', 'unit',
      'qualityGrade', 'expectedPrice', 'description',
      'farmLatitude', 'farmLongitude', 'district', 'state',
      'availabilityStatus',
    ];

    for (const field of allowedFields) {
      if (data[field] !== undefined) {
        if (['quantity', 'expectedPrice', 'farmLatitude', 'farmLongitude'].includes(field)) {
          updateData[field] = parseFloat(data[field]);
        } else {
          updateData[field] = data[field];
        }
      }
    }

    updateData.images = images;

    const updated = await prisma.cropListing.update({
      where: { id: listingId },
      data: updateData,
      include: { farmer: { select: { id: true, name: true, phone: true } } },
    });

    logger.info(`Crop listing updated: ${listingId}`);
    return updated;
  }

  /**
   * Delete a crop listing.
   * @param {string} listingId
   * @param {string} farmerId
   */
  async deleteCropListing(listingId, farmerId) {
    const listing = await prisma.cropListing.findUnique({
      where: { id: listingId },
    });

    if (!listing) {
      throw new NotFoundError(MESSAGES.CROP_NOT_FOUND);
    }

    if (listing.farmerId !== farmerId) {
      throw new ForbiddenError(MESSAGES.FORBIDDEN);
    }

    await prisma.cropListing.delete({ where: { id: listingId } });

    logger.info(`Crop listing deleted: ${listingId}`);
  }

  /**
   * Get enquiries received by farmer.
   * @param {string} farmerId
   * @param {object} query
   */
  async getFarmerEnquiries(farmerId, query) {
    const { page, limit, skip } = parsePagination(query);

    const where = {
      listing: {
        farmerId,
      },
    };

    const [enquiries, total] = await Promise.all([
      prisma.enquiry.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          buyer: { select: { id: true, name: true, phone: true, email: true, district: true, state: true } },
          listing: { select: { id: true, cropName: true, commodity: true, variety: true, quantity: true, unit: true, expectedPrice: true } },
        },
      }),
      prisma.enquiry.count({ where }),
    ]);

    const pagination = buildPaginationMeta(total, page, limit);
    return { enquiries, pagination };
  }

  /**
   * Accept/reject enquiry.
   * @param {string} farmerId
   * @param {string} enquiryId
   * @param {string} status
   */
  async respondToEnquiry(farmerId, enquiryId, status) {
    const enquiry = await prisma.enquiry.findUnique({
      where: { id: enquiryId },
      include: { listing: true },
    });

    if (!enquiry) {
      throw new NotFoundError('Enquiry not found');
    }

    if (enquiry.listing.farmerId !== farmerId) {
      throw new ForbiddenError('You do not have permission to perform this action');
    }

    const updated = await prisma.enquiry.update({
      where: { id: enquiryId },
      data: { status },
      include: {
        buyer: { select: { id: true, name: true, phone: true } },
        listing: { select: { id: true, cropName: true } },
      },
    });

    // Automatically create a completed transaction when enquiry is accepted
    if (status === 'accepted') {
      try {
        const existingTx = await prisma.transaction.findFirst({
          where: {
            buyerId: enquiry.buyerId,
            farmerId,
            listingId: enquiry.listingId,
          },
        });

        if (!existingTx) {
          await prisma.transaction.create({
            data: {
              buyerId: enquiry.buyerId,
              farmerId,
              listingId: enquiry.listingId,
              quantity: enquiry.listing.quantity || 1,
              totalPrice: (enquiry.listing.quantity || 1) * (enquiry.listing.expectedPrice || 0),
              status: 'completed',
            },
          });
        }
      } catch (err) {
        logger.warn(`Could not create transaction for accepted enquiry ${enquiryId}: ${err.message}`);
      }
    }

    logger.info(`Farmer ${farmerId} responded to enquiry ${enquiryId} with status ${status}`);
    return updated;
  }
}

module.exports = new FarmerService();
