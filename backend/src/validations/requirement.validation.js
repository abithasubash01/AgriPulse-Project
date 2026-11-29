/**
 * Express-validator schemas for Buyer Requirements and Purchase Requests.
 */

const { body, param, query } = require('express-validator');

const createRequirementValidation = [
  body('crop').notEmpty().withMessage('Crop name is required').isString().trim(),
  body('variety').optional({ nullable: true }).isString().trim(),
  body('quantityKg').isFloat({ min: 0.01 }).withMessage('Quantity must be greater than 0'),
  body('maxPricePerKg').isFloat({ min: 0.01 }).withMessage('Max price must be greater than 0'),
  body('location').optional({ nullable: true }).isString().trim(),
  body('district').optional({ nullable: true }).isString().trim(),
  body('state').optional({ nullable: true }).isString().trim(),
  body('maxDistanceKm').optional({ nullable: true }).isFloat({ min: 1 }),
  body('neededBy').optional({ nullable: true }).isISO8601().toDate(),
  body('notes').optional({ nullable: true }).isString().trim(),
];

const updateRequirementValidation = [
  param('id').isUUID().withMessage('Invalid requirement ID'),
  body('crop').optional().isString().trim(),
  body('variety').optional({ nullable: true }).isString().trim(),
  body('quantityKg').optional().isFloat({ min: 0.01 }),
  body('maxPricePerKg').optional().isFloat({ min: 0.01 }),
  body('location').optional({ nullable: true }).isString().trim(),
  body('district').optional({ nullable: true }).isString().trim(),
  body('state').optional({ nullable: true }).isString().trim(),
  body('maxDistanceKm').optional({ nullable: true }).isFloat({ min: 1 }),
  body('neededBy').optional({ nullable: true }).isISO8601().toDate(),
  body('notes').optional({ nullable: true }).isString().trim(),
  body('status').optional().isIn(['Active', 'Partially Matched', 'Fully Matched', 'Cancelled', 'Completed']),
];

const getRequirementMatchesValidation = [
  param('id').isUUID().withMessage('Invalid requirement ID'),
  query('variety').optional().isString().trim(),
  query('qualityGrade').optional().isString().trim(),
  query('maxDistance').optional().isFloat({ min: 1 }),
];

const sendPurchaseRequestsValidation = [
  body('requests').isArray({ min: 1 }).withMessage('At least one purchase request is required'),
  body('requests.*.requirementId').isUUID().withMessage('Invalid requirement ID in request'),
  body('requests.*.farmerId').isUUID().withMessage('Invalid farmer ID in request'),
  body('requests.*.listingId').optional({ nullable: true }).isUUID(),
  body('requests.*.crop').notEmpty().withMessage('Crop name is required'),
  body('requests.*.quantityKg').isFloat({ min: 0.01 }).withMessage('Quantity must be greater than 0'),
  body('requests.*.pricePerKg').isFloat({ min: 0.01 }).withMessage('Price must be greater than 0'),
];

const updatePurchaseRequestStatusValidation = [
  param('id').isUUID().withMessage('Invalid purchase request ID'),
  body('status').isIn(['Pending', 'Accepted', 'Rejected', 'Completed']).withMessage('Invalid status'),
];

module.exports = {
  createRequirementValidation,
  updateRequirementValidation,
  getRequirementMatchesValidation,
  sendPurchaseRequestsValidation,
  updatePurchaseRequestStatusValidation,
};
