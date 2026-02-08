const express = require('express');
const {
  getInventoryItems,
  getInventoryItem,
  createInventoryItem,
  updateInventoryItem,
  deleteInventoryItem,
  updateStock,
  getInventoryCategories,
  getLowStockAlerts,
  getExpiredItems,
  getInventorySummary
} = require('../controllers/inventoryController');

const router = express.Router();

const { protect, authorize, logActivity } = require('../middleware/auth');
const {
  validateInventoryCreation,
  validateInventoryUpdate,
  validateId
} = require('../middleware/validation');

// All routes require authentication
router.use(protect);

// Routes that don't require specific ID validation
router.get('/categories', getInventoryCategories);
router.get('/low-stock', getLowStockAlerts);
router.get('/expired', getExpiredItems);
router.get('/summary', getInventorySummary);

// Routes with ID parameter
router
  .route('/:id')
  .get(validateId, getInventoryItem)
  .put(
    authorize('admin', 'manager'),
    validateInventoryUpdate,
    logActivity('update_inventory', 'inventory'),
    updateInventoryItem
  )
  .delete(
    authorize('admin', 'manager'),
    validateId,
    logActivity('delete_inventory', 'inventory'),
    deleteInventoryItem
  );

// Special routes for inventory
router.put('/:id/stock',
  authorize('admin', 'manager'),
  validateId,
  logActivity('update_inventory', 'inventory'),
  updateStock
);

// Main inventory routes
router
  .route('/')
  .get(getInventoryItems)
  .post(
    authorize('admin', 'manager'),
    validateInventoryCreation,
    logActivity('create_inventory', 'inventory'),
    createInventoryItem
  );

module.exports = router;
