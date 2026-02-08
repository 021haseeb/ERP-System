const Supplier = require('../models/Supplier');
const Order = require('../models/Order');

// @desc    Get all suppliers
// @route   GET /api/suppliers
// @access  Private
const getSuppliers = async (req, res, next) => {
  try {
    const query = {};
    if (req.query.category) query.category = req.query.category;

    const suppliers = await Supplier.find(query).sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: suppliers.length, data: suppliers });
  } catch (err) {
    next(err);
  }
};

// @desc    Get single supplier
// @route   GET /api/suppliers/:id
// @access  Private
const getSupplier = async (req, res, next) => {
  try {
    const supplier = await Supplier.findById(req.params.id);
    if (!supplier) return res.status(404).json({ success: false, message: 'Supplier not found' });
    res.status(200).json({ success: true, data: supplier });
  } catch (err) {
    next(err);
  }
};

const createSupplier = async (req, res, next) => {
  try {
    const supplier = await Supplier.create({ ...req.body, createdBy: req.user.id });
    res.status(201).json({ success: true, data: supplier });
  } catch (err) {
    next(err);
  }
};

const updateSupplier = async (req, res, next) => {
  try {
    const supplier = await Supplier.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!supplier) return res.status(404).json({ success: false, message: 'Supplier not found' });
    res.status(200).json({ success: true, data: supplier });
  } catch (err) {
    next(err);
  }
};

const deleteSupplier = async (req, res, next) => {
  try {
    const supplier = await Supplier.findByIdAndDelete(req.params.id);
    if (!supplier) return res.status(404).json({ success: false, message: 'Supplier not found' });
    res.status(200).json({ success: true, message: 'Supplier deleted', data: {} });
  } catch (err) {
    next(err);
  }
};

const getSupplierCategories = async (req, res, next) => {
  try {
    const categories = await Supplier.distinct('categories');
    res.status(200).json({ success: true, data: categories });
  } catch (err) {
    next(err);
  }
};

const getSuppliersByCategory = async (req, res, next) => {
  try {
    const suppliers = await Supplier.find({ categories: req.params.category, isActive: true }).sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: suppliers.length, data: suppliers });
  } catch (err) {
    next(err);
  }
};

// Minimal purchase history: orders delivered (delivery orders) tied to a supplier is not modeled yet.
// We return recent completed orders as a placeholder for now (will be refined once purchase orders/invoices are modeled).
const getSupplierPurchaseHistory = async (req, res, next) => {
  try {
    const supplier = await Supplier.findById(req.params.id);
    if (!supplier) return res.status(404).json({ success: false, message: 'Supplier not found' });

    const orders = await Order.find({ status: 'completed' }).sort({ createdAt: -1 }).limit(50);

    res.status(200).json({
      success: true,
      data: {
        supplier,
        recentCompletedOrders: orders,
      },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getSuppliers,
  getSupplier,
  createSupplier,
  updateSupplier,
  deleteSupplier,
  getSupplierCategories,
  getSuppliersByCategory,
  getSupplierPurchaseHistory,
};
