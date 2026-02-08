const express = require('express');
const {
  getOrders,
  getOrder,
  createOrder,
  updateOrder,
  updateOrderStatus,
  cancelOrder,
  getOrdersByStatus,
  getTodayOrdersSummary
} = require('../controllers/orderController');

const router = express.Router();

const { protect, authorize, logActivity } = require('../middleware/auth');
const {
  validateOrderCreation,
  validateOrderUpdate,
  validateId
} = require('../middleware/validation');

// All routes require authentication
router.use(protect);

// Routes that don't require specific ID validation
router.get('/status/:status', getOrdersByStatus);
router.get('/today/summary', getTodayOrdersSummary);

// Routes with ID parameter
router
  .route('/:id')
  .get(validateId, getOrder)
  .put(
    validateOrderUpdate,
    logActivity('update_order', 'order'),
    updateOrder
  );

// Special routes for orders
router.put('/:id/status',
  validateId,
  logActivity('update_order', 'order'),
  updateOrderStatus
);

router.put('/:id/cancel',
  validateId,
  logActivity('cancel_order', 'order'),
  cancelOrder
);

// Main order routes
router
  .route('/')
  .get(getOrders)
  .post(
    validateOrderCreation,
    logActivity('create_order', 'order'),
    createOrder
  );

module.exports = router;
