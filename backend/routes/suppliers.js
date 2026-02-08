const express = require('express');
const {
  getSuppliers,
  getSupplier,
  createSupplier,
  updateSupplier,
  deleteSupplier,
  getSupplierCategories,
  getSuppliersByCategory,
  getSupplierPurchaseHistory
} = require('../controllers/supplierController');

const router = express.Router();

const { protect, authorize, logActivity } = require('../middleware/auth');
const {
  validateSupplierCreation,
  validateSupplierUpdate,
  validateId
} = require('../middleware/validation');

// All routes require authentication
router.use(protect);

// Routes that don't require specific ID validation
router.get('/categories', getSupplierCategories);
router.get('/category/:category', getSuppliersByCategory);

// Routes with ID parameter
router
  .route('/:id')
  .get(validateId, getSupplier)
  .put(
    authorize('admin', 'manager'),
    validateSupplierUpdate,
    logActivity('update_supplier', 'supplier'),
    updateSupplier
  )
  .delete(
    authorize('admin', 'manager'),
    validateId,
    logActivity('delete_supplier', 'supplier'),
    deleteSupplier
  );

// Special routes for suppliers
router.get('/:id/purchases', validateId, getSupplierPurchaseHistory);

// Main supplier routes
router
  .route('/')
  .get(getSuppliers)
  .post(
    authorize('admin', 'manager'),
    validateSupplierCreation,
    logActivity('create_supplier', 'supplier'),
    createSupplier
  );

module.exports = router;
