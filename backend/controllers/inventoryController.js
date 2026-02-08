const InventoryItem = require('../models/InventoryItem');

// @desc    Get all inventory items
// @route   GET /api/inventory
// @access  Private
const getInventoryItems = async (req, res, next) => {
  try {
    const query = {};
    if (req.query.category) query.category = req.query.category;

    const items = await InventoryItem.find(query)
      .populate('supplier', 'name')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: items.length, data: items });
  } catch (err) {
    next(err);
  }
};

// @desc    Get single inventory item
// @route   GET /api/inventory/:id
// @access  Private
const getInventoryItem = async (req, res, next) => {
  try {
    const item = await InventoryItem.findById(req.params.id).populate('supplier', 'name');
    if (!item) return res.status(404).json({ success: false, message: 'Inventory item not found' });
    res.status(200).json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
};

// @desc    Create inventory item
// @route   POST /api/inventory
// @access  Private/Admin/Manager
const createInventoryItem = async (req, res, next) => {
  try {
    const item = await InventoryItem.create({
      ...req.body,
      createdBy: req.user.id,
    });

    res.status(201).json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
};

// @desc    Update inventory item
// @route   PUT /api/inventory/:id
// @access  Private/Admin/Manager
const updateInventoryItem = async (req, res, next) => {
  try {
    const item = await InventoryItem.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!item) return res.status(404).json({ success: false, message: 'Inventory item not found' });
    res.status(200).json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
};

// @desc    Delete inventory item
// @route   DELETE /api/inventory/:id
// @access  Private/Admin/Manager
const deleteInventoryItem = async (req, res, next) => {
  try {
    const item = await InventoryItem.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Inventory item not found' });
    res.status(200).json({ success: true, message: 'Inventory item deleted', data: {} });
  } catch (err) {
    next(err);
  }
};

// @desc    Update stock
// @route   PUT /api/inventory/:id/stock
// @access  Private/Admin/Manager
const updateStock = async (req, res, next) => {
  try {
    const { type, quantity, reason, reference } = req.body;
    const qty = Number(quantity || 0);

    if (!type || !['in', 'out', 'adjustment'].includes(type)) {
      return res.status(400).json({ success: false, message: 'Invalid stock movement type' });
    }

    if (!qty || qty <= 0) {
      return res.status(400).json({ success: false, message: 'Quantity must be greater than 0' });
    }

    const item = await InventoryItem.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Inventory item not found' });

    let newStock = item.currentStock;
    if (type === 'in') newStock += qty;
    if (type === 'out') newStock -= qty;
    if (type === 'adjustment') newStock = qty;

    if (newStock < 0) {
      return res.status(400).json({ success: false, message: 'Stock cannot go below 0' });
    }

    item.currentStock = newStock;
    if (type === 'in') item.lastRestockedAt = new Date();

    item.movements.unshift({
      type,
      quantity: qty,
      reason,
      reference,
      createdBy: req.user.id,
      createdAt: new Date(),
    });

    await item.save();
    res.status(200).json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
};

const getInventoryCategories = async (req, res, next) => {
  try {
    const categories = await InventoryItem.distinct('category');
    res.status(200).json({ success: true, data: categories });
  } catch (err) {
    next(err);
  }
};

const getLowStockAlerts = async (req, res, next) => {
  try {
    const items = await InventoryItem.find({ $expr: { $lte: ['$currentStock', '$minStockLevel'] } })
      .sort({ currentStock: 1 });
    res.status(200).json({ success: true, count: items.length, data: items });
  } catch (err) {
    next(err);
  }
};

const getExpiredItems = async (req, res, next) => {
  try {
    const now = new Date();
    const items = await InventoryItem.find({ expiryDate: { $ne: null, $lte: now } }).sort({ expiryDate: 1 });
    res.status(200).json({ success: true, count: items.length, data: items });
  } catch (err) {
    next(err);
  }
};

const getInventorySummary = async (req, res, next) => {
  try {
    const totalItems = await InventoryItem.countDocuments();
    const lowStockCount = await InventoryItem.countDocuments({ $expr: { $lte: ['$currentStock', '$minStockLevel'] } });
    const expiredCount = await InventoryItem.countDocuments({ expiryDate: { $ne: null, $lte: new Date() } });

    res.status(200).json({
      success: true,
      data: { totalItems, lowStockCount, expiredCount },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getInventoryItems,
  getInventoryItem,
  createInventoryItem,
  updateInventoryItem,
  deleteInventoryItem,
  updateStock,
  getInventoryCategories,
  getLowStockAlerts,
  getExpiredItems,
  getInventorySummary,
};
