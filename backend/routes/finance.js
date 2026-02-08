const express = require('express');
const {
  getExpenses,
  getExpense,
  createExpense,
  updateExpense,
  deleteExpense,
  getExpenseCategories,
  getExpenseSummary,
  getProfitLossReport,
  getCashFlowReport
} = require('../controllers/financeController');

const router = express.Router();

const { protect, authorize, logActivity } = require('../middleware/auth');
const {
  validateExpenseCreation,
  validateExpenseUpdate,
  validateId
} = require('../middleware/validation');

// All routes require authentication
router.use(protect);

// Routes that don't require specific ID validation
router.get('/categories', getExpenseCategories);
router.get('/summary', getExpenseSummary);
router.get('/profit-loss', authorize('admin', 'manager', 'accountant'), getProfitLossReport);
router.get('/cash-flow', authorize('admin', 'manager', 'accountant'), getCashFlowReport);

// Routes with ID parameter
router
  .route('/:id')
  .get(validateId, getExpense)
  .put(
    authorize('admin', 'manager', 'accountant'),
    validateExpenseUpdate,
    logActivity('update_expense', 'expense'),
    updateExpense
  )
  .delete(
    authorize('admin', 'manager', 'accountant'),
    validateId,
    logActivity('delete_expense', 'expense'),
    deleteExpense
  );

// Main expense routes
router
  .route('/')
  .get(getExpenses)
  .post(
    authorize('admin', 'manager', 'accountant'),
    validateExpenseCreation,
    logActivity('create_expense', 'expense'),
    createExpense
  );

module.exports = router;
