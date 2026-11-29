/**
 * Buyer Requirement Controller – handles HTTP requests for requirement creation,
 * matching, and purchase requests.
 */

const requirementService = require('../services/requirement.service');
const { successResponse } = require('../utils/response');
const { MESSAGES, STATUS_CODES } = require('../constants');

class RequirementController {
  /**
   * POST /api/buyer/requirements
   */
  async createRequirement(req, res, next) {
    try {
      const buyerId = req.user.id;
      const requirement = await requirementService.createRequirement(buyerId, req.body);

      return successResponse(res, {
        message: 'Requirement posted successfully',
        data: requirement,
        statusCode: STATUS_CODES.CREATED,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/buyer/requirements
   */
  async getRequirements(req, res, next) {
    try {
      const buyerId = req.user.id;
      const { requirements, pagination } = await requirementService.getRequirements(buyerId, req.query);

      return successResponse(res, {
        message: MESSAGES.SUCCESS,
        data: requirements,
        pagination,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/buyer/requirements/:id
   */
  async getRequirementById(req, res, next) {
    try {
      const buyerId = req.user.id;
      const requirement = await requirementService.getRequirementById(req.params.id, buyerId);

      return successResponse(res, {
        message: MESSAGES.SUCCESS,
        data: requirement,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * PUT /api/buyer/requirements/:id
   */
  async updateRequirement(req, res, next) {
    try {
      const buyerId = req.user.id;
      const requirement = await requirementService.updateRequirement(req.params.id, buyerId, req.body);

      return successResponse(res, {
        message: 'Requirement updated successfully',
        data: requirement,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * DELETE /api/buyer/requirements/:id
   */
  async cancelRequirement(req, res, next) {
    try {
      const buyerId = req.user.id;
      const requirement = await requirementService.cancelRequirement(req.params.id, buyerId);

      return successResponse(res, {
        message: 'Requirement cancelled',
        data: requirement,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/buyer/requirements/:id/matches
   */
  async getMatches(req, res, next) {
    try {
      const buyerId = req.user.id;
      const result = await requirementService.getMatches(req.params.id, buyerId, req.query);

      return successResponse(res, {
        message: MESSAGES.SUCCESS,
        data: result.matches,
        meta: { requirement: result.requirement },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/buyer/requirements/purchase-requests
   */
  async sendPurchaseRequests(req, res, next) {
    try {
      const buyerId = req.user.id;
      const requests = await requirementService.sendPurchaseRequests(buyerId, req.body.requests);

      // Real-time socket notification to targeted farmers
      try {
        const { getIo } = require('../sockets');
        const io = getIo();
        if (Array.isArray(requests)) {
          requests.forEach((r) => {
            if (r.farmerId) {
              io.to(`user:${r.farmerId}`).emit('newPurchaseRequest', {
                buyerId,
                buyerName: req.user.name || 'A Buyer',
                quantityKg: r.quantityKg,
                offeredPricePerKg: r.offeredPricePerKg,
                crop: r.crop || 'Produce',
                requestId: r.id,
              });
            }
          });
        }
      } catch (sockErr) {
        // Continue normally if socket is not initialized
      }

      return successResponse(res, {
        message: 'Purchase requests sent successfully',
        data: requests,
        statusCode: STATUS_CODES.CREATED,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/buyer/requirements/purchase-requests
   */
  async getPurchaseRequests(req, res, next) {
    try {
      const buyerId = req.user.id;
      const { requests, pagination } = await requirementService.getPurchaseRequests(buyerId, req.query);

      return successResponse(res, {
        message: MESSAGES.SUCCESS,
        data: requests,
        pagination,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * PATCH /api/buyer/requirements/purchase-requests/:id/status
   */
  async updatePurchaseRequestStatus(req, res, next) {
    try {
      const request = await requirementService.updatePurchaseRequestStatus(req.params.id, req.body.status);

      return successResponse(res, {
        message: 'Purchase request status updated',
        data: request,
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new RequirementController();
