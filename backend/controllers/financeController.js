const Expense = require('../models/Expense');
const Order = require('../models/Order');

const getExpenses = async (req, res, next) => {
  try {
    const query = {};
    if (req.query.category) query.category = req.query.category;
    if (req.query.startDate && req.query.endDate) {
      query.date = { $gte: new Date(req.query.startDate), $lte: new Date(req.query.endDate) };
    }

    const expenses = await Expense.find(query)
      .populate('supplier', 'name')
      .populate('createdBy', 'name role')
      .sort({ date: -1 });

    res.status(200).json({ success: true, count: expenses.length, data: expenses });
  } catch (err) {
    next(err);
  }
};

const getExpense = async (req, res, next) => {
  try {
    const expense = await Expense.findById(req.params.id).populate('supplier', 'name');
    if (!expense) return res.status(404).json({ success: false, message: 'Expense not found' });
    res.status(200).json({ success: true, data: expense });
  } catch (err) {
    next(err);
  }
};

const createExpense = async (req, res, next) => {
  try {
    const expense = await Expense.create({ ...req.body, createdBy: req.user.id });
    res.status(201).json({ success: true, data: expense });
  } catch (err) {
    next(err);
  }
};

const updateExpense = async (req, res, next) => {
  try {
    const expense = await Expense.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!expense) return res.status(404).json({ success: false, message: 'Expense not found' });
    res.status(200).json({ success: true, data: expense });
  } catch (err) {
    next(err);
  }
};

const deleteExpense = async (req, res, next) => {
  try {
    const expense = await Expense.findByIdAndDelete(req.params.id);
    if (!expense) return res.status(404).json({ success: false, message: 'Expense not found' });
    res.status(200).json({ success: true, message: 'Expense deleted', data: {} });
  } catch (err) {
    next(err);
  }
};

const getExpenseCategories = async (req, res, next) => {
  try {
    const categories = await Expense.distinct('category');
    res.status(200).json({ success: true, data: categories });
  } catch (err) {
    next(err);
  }
};

const getExpenseSummary = async (req, res, next) => {
  try {
    const start = req.query.startDate ? new Date(req.query.startDate) : new Date(new Date().toDateString());
    const end = req.query.endDate ? new Date(req.query.endDate) : new Date();

    const agg = await Expense.aggregate([
      { $match: { date: { $gte: start, $lte: end } } },
      { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { total: -1 } },
    ]);

    const total = agg.reduce((sum, row) => sum + row.total, 0);

    res.status(200).json({ success: true, data: { start, end, total, byCategory: agg } });
  } catch (err) {
    next(err);
  }
};

const getProfitLossReport = async (req, res, next) => {
  try {
    const start = req.query.startDate ? new Date(req.query.startDate) : new Date(new Date().toDateString());
    const end = req.query.endDate ? new Date(req.query.endDate) : new Date();

    const salesAgg = await Order.aggregate([
      { $match: { status: 'completed', createdAt: { $gte: start, $lte: end } } },
      { $group: { _id: null, revenue: { $sum: '$total' } } },
    ]);

    const expenseAgg = await Expense.aggregate([
      { $match: { date: { $gte: start, $lte: end } } },
      { $group: { _id: null, expenses: { $sum: '$amount' } } },
    ]);

    const revenue = salesAgg[0]?.revenue || 0;
    const expenses = expenseAgg[0]?.expenses || 0;
    const profit = revenue - expenses;

    res.status(200).json({ success: true, data: { start, end, revenue, expenses, profit } });
  } catch (err) {
    next(err);
  }
};

const getCashFlowReport = async (req, res, next) => {
  try {
    const start = req.query.startDate ? new Date(req.query.startDate) : new Date(new Date().toDateString());
    const end = req.query.endDate ? new Date(req.query.endDate) : new Date();

    const inflowAgg = await Order.aggregate([
      { $match: { status: 'completed', createdAt: { $gte: start, $lte: end } } },
      { $group: { _id: '$payment.method', inflow: { $sum: '$total' } } },
      { $sort: { inflow: -1 } },
    ]);

    const outflowAgg = await Expense.aggregate([
      { $match: { date: { $gte: start, $lte: end } } },
      { $group: { _id: '$paymentMethod', outflow: { $sum: '$amount' } } },
      { $sort: { outflow: -1 } },
    ]);

    const inflowTotal = inflowAgg.reduce((s, r) => s + r.inflow, 0);
    const outflowTotal = outflowAgg.reduce((s, r) => s + r.outflow, 0);

    res.status(200).json({
      success: true,
      data: {
        start,
        end,
        inflow: { total: inflowTotal, byMethod: inflowAgg },
        outflow: { total: outflowTotal, byMethod: outflowAgg },
        net: inflowTotal - outflowTotal,
      },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getExpenses,
  getExpense,
  createExpense,
  updateExpense,
  deleteExpense,
  getExpenseCategories,
  getExpenseSummary,
  getProfitLossReport,
  getCashFlowReport,
};
