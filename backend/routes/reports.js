const express = require('express');
const {
  getSalesReport,
  getBestSellingItems,
  getInventoryUsageReport,
  getEmployeePerformanceReport,
  getCustomerAnalytics,
  getDailySummary,
  getWeeklySummary,
  getMonthlySummary,
  exportReport
} = require('../controllers/reportsController');

const router = express.Router();

const { protect, authorize } = require('../middleware/auth');

// All routes require authentication
router.use(protect);

// Sales reports
router.get('/sales', getSalesReport);
router.get('/best-selling-items', getBestSellingItems);

// Inventory reports
router.get('/inventory-usage', getInventoryUsageReport);

// Employee reports
router.get('/employee-performance', authorize('admin', 'manager'), getEmployeePerformanceReport);

// Customer reports
router.get('/customer-analytics', authorize('admin', 'manager'), getCustomerAnalytics);

// Summary reports
router.get('/daily-summary', getDailySummary);
router.get('/weekly-summary', getWeeklySummary);
router.get('/monthly-summary', getMonthlySummary);

// Export reports
router.get('/export/:type', authorize('admin', 'manager'), exportReport);

module.exports = router;
