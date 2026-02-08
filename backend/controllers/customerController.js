const Customer = require('../models/Customer');
const Order = require('../models/Order');

const getCustomers = async (req, res, next) => {
  try {
    const customers = await Customer.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: customers.length, data: customers });
  } catch (err) {
    next(err);
  }
};

const getCustomer = async (req, res, next) => {
  try {
    const customer = await Customer.findById(req.params.id);
    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });
    res.status(200).json({ success: true, data: customer });
  } catch (err) {
    next(err);
  }
};

const createCustomer = async (req, res, next) => {
  try {
    const customer = await Customer.create({ ...req.body, createdBy: req.user.id });
    res.status(201).json({ success: true, data: customer });
  } catch (err) {
    next(err);
  }
};

const updateCustomer = async (req, res, next) => {
  try {
    const customer = await Customer.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });
    res.status(200).json({ success: true, data: customer });
  } catch (err) {
    next(err);
  }
};

const deleteCustomer = async (req, res, next) => {
  try {
    const customer = await Customer.findByIdAndDelete(req.params.id);
    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });
    res.status(200).json({ success: true, message: 'Customer deleted', data: {} });
  } catch (err) {
    next(err);
  }
};

const getCustomerOrderHistory = async (req, res, next) => {
  try {
    const customer = await Customer.findById(req.params.id);
    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });

    const orders = await Order.find({ 'customer.phone': customer.phone }).sort({ createdAt: -1 }).limit(100);

    res.status(200).json({ success: true, data: { customer, orders } });
  } catch (err) {
    next(err);
  }
};

const addLoyaltyPoints = async (req, res, next) => {
  try {
    const points = Number(req.body.points || 0);
    if (!points || points <= 0) return res.status(400).json({ success: false, message: 'Points must be > 0' });

    const customer = await Customer.findById(req.params.id);
    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });

    await customer.addLoyaltyPoints(points);
    res.status(200).json({ success: true, data: customer });
  } catch (err) {
    next(err);
  }
};

const redeemPoints = async (req, res, next) => {
  try {
    const points = Number(req.body.points || 0);
    if (!points || points <= 0) return res.status(400).json({ success: false, message: 'Points must be > 0' });

    const customer = await Customer.findById(req.params.id);
    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });

    await customer.redeemPoints(points);
    res.status(200).json({ success: true, data: customer });
  } catch (err) {
    next(err);
  }
};

const getCustomerAnalytics = async (req, res, next) => {
  try {
    const top = await Customer.find({ isActive: true })
      .sort({ 'loyalty.points': -1 })
      .limit(10)
      .select('name phone loyalty');

    const total = await Customer.countDocuments();

    res.status(200).json({
      success: true,
      data: {
        totalCustomers: total,
        topCustomersByPoints: top,
      },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getCustomers,
  getCustomer,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  getCustomerOrderHistory,
  addLoyaltyPoints,
  redeemPoints,
  getCustomerAnalytics,
};
