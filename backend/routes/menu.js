const express = require('express');
const {
  getMenuItems,
  getMenuItem,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
  getMenuCategories,
  toggleAvailability,
  getMenuItemsByCategory,
  bulkUpdateMenuItems
} = require('../controllers/menuController');

const MenuItem = require('../models/MenuItem');

const router = express.Router();

const { protect, authorize, logActivity } = require('../middleware/auth');
const {
  validateMenuItemCreation,
  validateMenuItemUpdate,
  validateId
} = require('../middleware/validation');

// All routes require authentication
router.use(protect);

// Routes that don't require specific ID validation
router.get('/categories', getMenuCategories);
router.get('/category/:category', getMenuItemsByCategory);
router.post('/bulk-update',
  authorize('admin', 'manager'),
  logActivity('bulk_update_menu_items', 'menu_item'),
  bulkUpdateMenuItems
);

// Routes with ID parameter
router
  .route('/:id')
  .get(validateId, getMenuItem)
  .put(
    authorize('admin', 'manager'),
    validateMenuItemUpdate,
    logActivity('update_menu_item', 'menu_item'),
    updateMenuItem
  )
  .delete(
    authorize('admin', 'manager'),
    validateId,
    logActivity('delete_menu_item', 'menu_item'),
    deleteMenuItem
  );

// Special routes for menu items
router.put('/:id/toggle-availability',
  authorize('admin', 'manager'),
  validateId,
  logActivity('update_menu_item', 'menu_item'),
  toggleAvailability
);

// Main menu routes
router
  .route('/')
  .get(getMenuItems)
  .post(
    authorize('admin', 'manager'),
    validateMenuItemCreation,
    logActivity('create_menu_item', 'menu_item'),
    createMenuItem
  );

module.exports = router;
