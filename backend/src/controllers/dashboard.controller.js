/**
 * Dashboard controller – handles HTTP requests for dashboard stats endpoints.
 */

const dashboardService = require('../services/dashboard.service');
const { successResponse } = require('../utils/response');
const { MESSAGES } = require('../constants');

class DashboardController {
  /**
   * GET /api/dashboard/farmer
   */
  async getFarmerStats(req, res, next) {
    try {
      const farmerId = req.user.id;
      const stats = await dashboardService.getFarmerStats(farmerId);

      return successResponse(res, {
        message: MESSAGES.SUCCESS,
        data: stats,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/dashboard/buyer
   */
  async getBuyerStats(req, res, next) {
    try {
      const buyerId = req.user.id;
      const stats = await dashboardService.getBuyerStats(buyerId);

      return successResponse(res, {
        message: MESSAGES.SUCCESS,
        data: stats,
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new DashboardController();
