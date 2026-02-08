const Order = require('../models/Order');
const InventoryItem = require('../models/InventoryItem');

const getDashboardOverview = async (req, res, next) => {
  try {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    const todayRevenueAgg = await Order.aggregate([
      { $match: { status: 'completed', createdAt: { $gte: todayStart, $lte: todayEnd } } },
      { $group: { _id: null, revenue: { $sum: '$total' }, orders: { $sum: 1 } } },
    ]);

    const lowStockCount = await InventoryItem.countDocuments({ $expr: { $lte: ['$currentStock', '$minStockLevel'] } });

    res.status(200).json({
      success: true,
      data: {
        today: {
          revenue: todayRevenueAgg[0]?.revenue || 0,
          orders: todayRevenueAgg[0]?.orders || 0,
        },
        lowStockCount,
      },
    });
  } catch (err) {
    next(err);
  }
};

const getSalesChart = async (req, res, next) => {
  try {
    const days = Number(req.query.days || 14);
    const start = new Date();
    start.setDate(start.getDate() - days);

    const data = await Order.aggregate([
      { $match: { status: 'completed', createdAt: { $gte: start } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          revenue: { $sum: '$total' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

const getOrdersChart = async (req, res, next) => {
  try {
    const days = Number(req.query.days || 14);
    const start = new Date();
    start.setDate(start.getDate() - days);

    const data = await Order.aggregate([
      { $match: { createdAt: { $gte: start } } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

const getInventoryChart = async (req, res, next) => {
  try {
    const data = await InventoryItem.aggregate([
      { $group: { _id: '$category', items: { $sum: 1 } } },
      { $sort: { items: -1 } },
    ]);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

const getTopSellingItems = async (req, res, next) => {
  try {
    const days = Number(req.query.days || 30);
    const start = new Date();
    start.setDate(start.getDate() - days);

    const data = await Order.aggregate([
      { $match: { status: 'completed', createdAt: { $gte: start } } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.menuItem',
          quantity: { $sum: '$items.quantity' },
          revenue: { $sum: { $multiply: ['$items.quantity', '$items.price'] } },
        },
      },
      { $sort: { quantity: -1 } },
      { $limit: 10 },
    ]);

    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

const getRecentOrders = async (req, res, next) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 }).limit(10);
    res.status(200).json({ success: true, data: orders });
  } catch (err) {
    next(err);
  }
};

const getLowStockAlerts = async (req, res, next) => {
  try {
    const items = await InventoryItem.find({ $expr: { $lte: ['$currentStock', '$minStockLevel'] } })
      .sort({ currentStock: 1 })
      .limit(20);
    res.status(200).json({ success: true, count: items.length, data: items });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getDashboardOverview,
  getSalesChart,
  getOrdersChart,
  getInventoryChart,
  getTopSellingItems,
  getRecentOrders,
  getLowStockAlerts,
};
