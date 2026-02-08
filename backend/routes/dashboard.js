const express = require('express');
const {
  getDashboardOverview,
  getSalesChart,
  getOrdersChart,
  getInventoryChart,
  getTopSellingItems,
  getRecentOrders,
  getLowStockAlerts
} = require('../controllers/dashboardController');

const router = express.Router();

const { protect } = require('../middleware/auth');

// All routes require authentication
router.use(protect);

// Dashboard routes
router.get('/overview', getDashboardOverview);
router.get('/charts/sales', getSalesChart);
router.get('/charts/orders', getOrdersChart);
router.get('/charts/inventory', getInventoryChart);
router.get('/top-selling-items', getTopSellingItems);
router.get('/recent-orders', getRecentOrders);
router.get('/low-stock-alerts', getLowStockAlerts);

module.exports = router;
