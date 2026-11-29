const express = require('express');
const router = express.Router();

const dashboardController = require('../controllers/dashboard.controller');
const { authenticate } = require('../middlewares/auth');
const { authorize } = require('../middlewares/role');
const { ROLES } = require('../constants');

// Apply authentication to all dashboard routes
router.use(authenticate);

// Farmer stats route
router.get('/farmer', authorize(ROLES.FARMER, ROLES.ADMIN), dashboardController.getFarmerStats);

// Buyer stats route
router.get('/buyer', authorize(ROLES.BUYER, ROLES.ADMIN), dashboardController.getBuyerStats);

module.exports = router;
