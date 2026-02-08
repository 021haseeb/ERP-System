const Order = require('../models/Order');
const MenuItem = require('../models/MenuItem');

// @desc    Get all orders
// @route   GET /api/orders
// @access  Private
const getOrders = async (req, res, next) => {
  try {
    const query = {};

    if (req.query.status) query.status = req.query.status;
    if (req.query.type) query.type = req.query.type;

    const orders = await Order.find(query)
      .populate('createdBy', 'name role')
      .populate('delivery.rider', 'name role')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: orders.length,
      data: orders,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get single order
// @route   GET /api/orders/:id
// @access  Private
const getOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('createdBy', 'name role')
      .populate('preparedBy', 'name role')
      .populate('delivery.rider', 'name role')
      .populate('items.menuItem');

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    res.status(200).json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
};

function normalizeOrderItems(items = []) {
  return items.map((it) => ({
    menuItem: it.menuItem,
    quantity: Number(it.quantity || 0),
    price: Number(it.price || 0),
    addOns: Array.isArray(it.addOns) ? it.addOns : [],
    specialInstructions: it.specialInstructions,
  }));
}

// @desc    Create new order
// @route   POST /api/orders
// @access  Private
const createOrder = async (req, res, next) => {
  try {
    const items = normalizeOrderItems(req.body.items);

    // Optional validation: ensure menu items exist
    const ids = items.map((i) => i.menuItem);
    const existing = await MenuItem.countDocuments({ _id: { $in: ids } });
    if (existing !== ids.length) {
      return res.status(400).json({
        success: false,
        message: 'One or more menu items are invalid',
      });
    }

    const order = new Order({
      customer: req.body.customer || {},
      type: req.body.type,
      status: 'pending',
      items,
      discount: Number(req.body.discount || 0),
      payment: {
        method: req.body.payment?.method,
        status: req.body.payment?.status || 'pending',
        amount: Number(req.body.payment?.amount || 0),
        transactionId: req.body.payment?.transactionId,
      },
      delivery: req.body.delivery || {},
      tableNumber: req.body.tableNumber,
      createdBy: req.user.id,
      notes: req.body.notes,
      subtotal: 0,
      tax: 0,
      total: 0,
    });

    order.calculateTotals();

    // Default payment amount = total if not provided
    if (!order.payment.amount) {
      order.payment.amount = order.total;
    }

    await order.save();

    res.status(201).json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
};

// @desc    Update order (items/notes/etc)
// @route   PUT /api/orders/:id
// @access  Private
const updateOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

    // Only allow update if not completed/cancelled
    if (['completed', 'cancelled'].includes(order.status)) {
      return res.status(400).json({ success: false, message: 'Cannot modify a completed/cancelled order' });
    }

    if (req.body.items) {
      order.items = normalizeOrderItems(req.body.items);
    }
    if (req.body.customer) order.customer = req.body.customer;
    if (req.body.discount !== undefined) order.discount = Number(req.body.discount || 0);
    if (req.body.notes !== undefined) order.notes = req.body.notes;

    if (req.body.payment) {
      order.payment = {
        ...order.payment,
        ...req.body.payment,
        amount: Number(req.body.payment.amount ?? order.payment.amount),
      };
    }

    order.calculateTotals();
    await order.save();

    res.status(200).json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
};

// @desc    Update order status
// @route   PUT /api/orders/:id/status
// @access  Private
const updateOrderStatus = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

    const status = req.body.status;
    if (!status) return res.status(400).json({ success: false, message: 'Status is required' });

    order.status = status;

    if (['preparing', 'ready'].includes(status)) {
      order.preparedBy = req.user.id;
    }

    if (status === 'completed') {
      order.completedAt = new Date();
      if (order.payment.status !== 'paid') {
        order.payment.status = 'paid';
        order.payment.paidAt = new Date();
      }
    }

    await order.save();
    res.status(200).json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
};

// @desc    Cancel an order
// @route   PUT /api/orders/:id/cancel
// @access  Private
const cancelOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

    if (order.status === 'completed') {
      return res.status(400).json({ success: false, message: 'Cannot cancel a completed order' });
    }

    order.status = 'cancelled';
    await order.save();

    res.status(200).json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
};

// @desc    Get orders by status
// @route   GET /api/orders/status/:status
// @access  Private
const getOrdersByStatus = async (req, res, next) => {
  try {
    const status = req.params.status;
    const orders = await Order.getOrdersByStatus(status);
    res.status(200).json({ success: true, count: orders.length, data: orders });
  } catch (err) {
    next(err);
  }
};

// @desc    Today's orders summary
// @route   GET /api/orders/today/summary
// @access  Private
const getTodayOrdersSummary = async (req, res, next) => {
  try {
    const start = new Date();
    start.setHours(0, 0, 0, 0);

    const end = new Date();
    end.setHours(23, 59, 59, 999);

    const orders = await Order.find({ createdAt: { $gte: start, $lte: end } });

    const totalOrders = orders.length;
    const completedOrders = orders.filter((o) => o.status === 'completed').length;
    const cancelledOrders = orders.filter((o) => o.status === 'cancelled').length;
    const totalRevenue = orders
      .filter((o) => o.status === 'completed')
      .reduce((sum, o) => sum + Number(o.total || 0), 0);

    res.status(200).json({
      success: true,
      data: {
        date: start.toISOString().slice(0, 10),
        totalOrders,
        completedOrders,
        cancelledOrders,
        totalRevenue,
      },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getOrders,
  getOrder,
  createOrder,
  updateOrder,
  updateOrderStatus,
  cancelOrder,
  getOrdersByStatus,
  getTodayOrdersSummary,
};
