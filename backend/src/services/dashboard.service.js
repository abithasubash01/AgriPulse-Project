/**
 * Dashboard service – business logic for farmer and buyer dashboard aggregation.
 */

const { prisma } = require('../config/database');
const logger = require('../utils/logger');

class DashboardService {
  /**
   * Get statistics for Farmer Dashboard.
   * @param {string} farmerId
   */
  async getFarmerStats(farmerId) {
    logger.debug(`Fetching farmer dashboard stats for user: ${farmerId}`);

    // 1. Active Crop Listings
    const activeListingsCount = await prisma.cropListing.count({
      where: {
        farmerId,
        availabilityStatus: 'available',
      },
    });

    // 2. Total Quantity Available
    const quantityResult = await prisma.cropListing.aggregate({
      where: {
        farmerId,
        availabilityStatus: 'available',
      },
      _sum: {
        quantity: true,
      },
    });
    const totalQuantityAvailable = quantityResult._sum.quantity || 0;

    // 3. Buyer Enquiries
    const buyerEnquiriesCount = await prisma.enquiry.count({
      where: {
        listing: {
          farmerId,
        },
      },
    });

    // 4. Pending Requests (Pending transactions + pending enquiries)
    const pendingTransactionsCount = await prisma.transaction.count({
      where: {
        farmerId,
        status: 'pending',
      },
    });
    const pendingEnquiriesCount = await prisma.enquiry.count({
      where: {
        listing: {
          farmerId,
        },
        status: 'pending',
      },
    });
    const pendingRequestsCount = pendingTransactionsCount + pendingEnquiriesCount;

    // 5. Completed Sales
    const completedSalesCount = await prisma.transaction.count({
      where: {
        farmerId,
        status: 'completed',
      },
    });

    // 6. Total Sales Value
    const salesValueResult = await prisma.transaction.aggregate({
      where: {
        farmerId,
        status: 'completed',
      },
      _sum: {
        totalPrice: true,
      },
    });
    const totalSalesValue = salesValueResult._sum.totalPrice || 0;

    return {
      activeListingsCount,
      totalQuantityAvailable,
      buyerEnquiriesCount,
      pendingRequestsCount,
      completedSalesCount,
      totalSalesValue,
    };
  }

  /**
   * Get statistics for Buyer Dashboard.
   * @param {string} buyerId
   */
  async getBuyerStats(buyerId) {
    logger.debug(`Fetching buyer dashboard stats for user: ${buyerId}`);

    // 1. Active Crop Searches (mapped to Bookmarks count since no Requirement table exists)
    const activeCropSearches = await prisma.bookmark.count({
      where: {
        userId: buyerId,
      },
    });

    // 2. Enquiries Sent
    const enquiriesSent = await prisma.enquiry.count({
      where: {
        buyerId,
      },
    });

    // 3. Pending Requests (enquiries pending + transactions pending)
    const pendingTransactionsCount = await prisma.transaction.count({
      where: {
        buyerId,
        status: 'pending',
      },
    });
    const pendingEnquiriesCount = await prisma.enquiry.count({
      where: {
        buyerId,
        status: 'pending',
      },
    });
    const pendingRequests = pendingTransactionsCount + pendingEnquiriesCount;

    // 4. Active Orders (mapped to pending transactions)
    const activeOrders = pendingTransactionsCount;

    // 5. Completed Purchases
    const completedPurchases = await prisma.transaction.count({
      where: {
        buyerId,
        status: 'completed',
      },
    });

    // 6. Total Purchase Value
    const purchaseValueResult = await prisma.transaction.aggregate({
      where: {
        buyerId,
        status: 'completed',
      },
      _sum: {
        totalPrice: true,
      },
    });
    const totalPurchaseValue = purchaseValueResult._sum.totalPrice || 0;

    return {
      activeCropSearches,
      enquiriesSent,
      pendingRequests,
      activeOrders,
      completedPurchases,
      totalPurchaseValue,
    };
  }
}

module.exports = new DashboardService();
