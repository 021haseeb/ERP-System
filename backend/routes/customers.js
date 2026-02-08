const express = require('express');
const {
  getCustomers,
  getCustomer,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  getCustomerOrderHistory,
  addLoyaltyPoints,
  redeemPoints,
  getCustomerAnalytics
} = require('../controllers/customerController');

const router = express.Router();

const { protect, authorize, logActivity } = require('../middleware/auth');
const {
  validateCustomerCreation,
  validateCustomerUpdate,
  validateId
} = require('../middleware/validation');

// All routes require authentication
router.use(protect);

// Routes that don't require specific ID validation
router.get('/analytics', authorize('admin', 'manager'), getCustomerAnalytics);

// Routes with ID parameter
router
  .route('/:id')
  .get(validateId, getCustomer)
  .put(
    validateCustomerUpdate,
    logActivity('update_customer', 'customer'),
    updateCustomer
  )
  .delete(
    authorize('admin', 'manager'),
    validateId,
    logActivity('delete_customer', 'customer'),
    deleteCustomer
  );

// Special routes for customers
router.get('/:id/orders', validateId, getCustomerOrderHistory);
router.put('/:id/add-points',
  authorize('admin', 'manager', 'cashier'),
  validateId,
  logActivity('update_customer', 'customer'),
  addLoyaltyPoints
);
router.put('/:id/redeem-points',
  authorize('admin', 'manager', 'cashier'),
  validateId,
  logActivity('update_customer', 'customer'),
  redeemPoints
);

// Main customer routes
router
  .route('/')
  .get(getCustomers)
  .post(
    validateCustomerCreation,
    logActivity('create_customer', 'customer'),
    createCustomer
  );

module.exports = router;
