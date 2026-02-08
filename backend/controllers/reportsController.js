const ExcelJS = require('exceljs');
const PDFDocument = require('pdfkit');

const Order = require('../models/Order');
const Expense = require('../models/Expense');
const InventoryItem = require('../models/InventoryItem');
const Customer = require('../models/Customer');

async function summaryBetween(start, end) {
  const orders = await Order.find({
    status: 'completed',
    createdAt: { $gte: start, $lte: end },
  });
  const expenses = await Expense.find({ date: { $gte: start, $lte: end } });

  const revenue = orders.reduce((s, o) => s + Number(o.total || 0), 0);
  const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);

  return {
    start,
    end,
    revenue,
    expenses: totalExpenses,
    profit: revenue - totalExpenses,
    ordersCount: orders.length,
    expensesCount: expenses.length,
  };
}

// =====================
// Report endpoints used by routes/reports.js
// =====================

const getSalesReport = async (req, res, next) => {
  try {
    const start = req.query.startDate ? new Date(req.query.startDate) : new Date(new Date().toDateString());
    const end = req.query.endDate ? new Date(req.query.endDate) : new Date();
    const type = req.query.type;

    const match = { status: 'completed', createdAt: { $gte: start, $lte: end } };
    if (type) match.type = type;

    const agg = await Order.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          revenue: { $sum: '$total' },
          orders: { $sum: 1 },
          avgOrderValue: { $avg: '$total' },
        },
      },
    ]);

    res.status(200).json({
      success: true,
      data: {
        start,
        end,
        type: type || 'all',
        revenue: agg[0]?.revenue || 0,
        orders: agg[0]?.orders || 0,
        avgOrderValue: agg[0]?.avgOrderValue || 0,
      },
    });
  } catch (err) {
    next(err);
  }
};

const getBestSellingItems = async (req, res, next) => {
  try {
    const start = req.query.startDate ? new Date(req.query.startDate) : new Date(new Date().toDateString());
    const end = req.query.endDate ? new Date(req.query.endDate) : new Date();
    const limit = Number(req.query.limit || 10);

    const items = await Order.aggregate([
      { $match: { status: 'completed', createdAt: { $gte: start, $lte: end } } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.menuItem',
          totalQuantity: { $sum: '$items.quantity' },
          totalRevenue: { $sum: { $multiply: ['$items.quantity', '$items.price'] } },
        },
      },
      { $sort: { totalQuantity: -1 } },
      { $limit: limit },
    ]);

    res.status(200).json({ success: true, data: { start, end, items } });
  } catch (err) {
    next(err);
  }
};

const getInventoryUsageReport = async (req, res, next) => {
  try {
    const start = req.query.startDate ? new Date(req.query.startDate) : new Date(new Date().toDateString());
    const end = req.query.endDate ? new Date(req.query.endDate) : new Date();

    const movements = await InventoryItem.aggregate([
      { $unwind: '$movements' },
      { $match: { 'movements.createdAt': { $gte: start, $lte: end } } },
      {
        $group: {
          _id: { itemId: '$_id', name: '$name', unit: '$unit', type: '$movements.type' },
          totalQuantity: { $sum: '$movements.quantity' },
          movementCount: { $sum: 1 },
        },
      },
      { $sort: { totalQuantity: -1 } },
    ]);

    res.status(200).json({ success: true, data: { start, end, movements } });
  } catch (err) {
    next(err);
  }
};

const getEmployeePerformanceReport = async (req, res, next) => {
  try {
    const start = req.query.startDate ? new Date(req.query.startDate) : new Date(new Date().toDateString());
    const end = req.query.endDate ? new Date(req.query.endDate) : new Date();

    const createdBy = await Order.aggregate([
      { $match: { createdAt: { $gte: start, $lte: end } } },
      { $group: { _id: '$createdBy', ordersCreated: { $sum: 1 }, revenue: { $sum: '$total' } } },
      { $sort: { ordersCreated: -1 } },
      { $limit: 20 },
    ]);

    const preparedBy = await Order.aggregate([
      { $match: { preparedBy: { $ne: null }, createdAt: { $gte: start, $lte: end } } },
      { $group: { _id: '$preparedBy', ordersPrepared: { $sum: 1 } } },
      { $sort: { ordersPrepared: -1 } },
      { $limit: 20 },
    ]);

    res.status(200).json({ success: true, data: { start, end, createdBy, preparedBy } });
  } catch (err) {
    next(err);
  }
};

const getCustomerAnalytics = async (req, res, next) => {
  try {
    const totalCustomers = await Customer.countDocuments();
    const topCustomersByPoints = await Customer.find({ isActive: true })
      .sort({ 'loyalty.points': -1 })
      .limit(10)
      .select('name phone loyalty');

    res.status(200).json({ success: true, data: { totalCustomers, topCustomersByPoints } });
  } catch (err) {
    next(err);
  }
};

// Summary reports
const getDailySummary = async (req, res, next) => {
  try {
    const date = req.query.date ? new Date(req.query.date) : new Date();
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(date);
    end.setHours(23, 59, 59, 999);

    const data = await summaryBetween(start, end);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

const getWeeklySummary = async (req, res, next) => {
  try {
    const now = req.query.date ? new Date(req.query.date) : new Date();
    const day = now.getDay();
    const diff = (day + 6) % 7; // monday-based

    const start = new Date(now);
    start.setDate(now.getDate() - diff);
    start.setHours(0, 0, 0, 0);

    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    end.setHours(23, 59, 59, 999);

    const data = await summaryBetween(start, end);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

const getMonthlySummary = async (req, res, next) => {
  try {
    const now = req.query.date ? new Date(req.query.date) : new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    start.setHours(0, 0, 0, 0);
    end.setHours(23, 59, 59, 999);

    const data = await summaryBetween(start, end);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

const exportReport = async (req, res, next) => {
  try {
    const type = req.params.type;
    const start = req.query.startDate ? new Date(req.query.startDate) : new Date(new Date().toDateString());
    const end = req.query.endDate ? new Date(req.query.endDate) : new Date();

    const data = await summaryBetween(start, end);

    if (type === 'excel') {
      const wb = new ExcelJS.Workbook();
      const ws = wb.addWorksheet('Summary');
      ws.columns = [
        { header: 'Metric', key: 'metric', width: 25 },
        { header: 'Value', key: 'value', width: 25 },
      ];

      Object.entries({
        start: data.start.toISOString(),
        end: data.end.toISOString(),
        revenue: data.revenue,
        expenses: data.expenses,
        profit: data.profit,
        ordersCount: data.ordersCount,
        expensesCount: data.expensesCount,
      }).forEach(([metric, value]) => ws.addRow({ metric, value }));

      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', 'attachment; filename="report.xlsx"');
      await wb.xlsx.write(res);
      return res.end();
    }

    if (type === 'pdf') {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename="report.pdf"');

      const doc = new PDFDocument({ margin: 50 });
      doc.pipe(res);

      doc.fontSize(18).text('ERP Report Summary', { align: 'left' });
      doc.moveDown();
      doc.fontSize(12);
      doc.text(`Start: ${data.start.toISOString()}`);
      doc.text(`End: ${data.end.toISOString()}`);
      doc.moveDown();
      doc.text(`Revenue: ${data.revenue}`);
      doc.text(`Expenses: ${data.expenses}`);
      doc.text(`Profit: ${data.profit}`);
      doc.text(`Orders: ${data.ordersCount}`);
      doc.text(`Expenses records: ${data.expensesCount}`);

      doc.end();
      return;
    }

    // JSON fallback
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getSalesReport,
  getBestSellingItems,
  getInventoryUsageReport,
  getEmployeePerformanceReport,
  getCustomerAnalytics,
  getDailySummary,
  getWeeklySummary,
  getMonthlySummary,
  exportReport,
};
