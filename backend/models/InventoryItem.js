const mongoose = require('mongoose');

const stockMovementSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['in', 'out', 'adjustment'], required: true },
    quantity: { type: Number, required: true },
    reason: { type: String, trim: true, maxlength: 200 },
    reference: { type: String, trim: true, maxlength: 100 },
    createdAt: { type: Date, default: Date.now },
    createdBy: { type: mongoose.Schema.ObjectId, ref: 'User' },
  },
  { _id: false }
);

const inventoryItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please add a name'],
      trim: true,
      maxlength: 100,
      index: true,
    },
    description: { type: String, trim: true, maxlength: 500 },
    category: {
      type: String,
      enum: ['ingredients', 'packaging', 'beverages', 'cleaning', 'equipment'],
      required: true,
      index: true,
    },
    unit: {
      type: String,
      enum: ['kg', 'g', 'l', 'ml', 'pieces', 'boxes', 'cans', 'bottles'],
      required: true,
    },
    currentStock: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    minStockLevel: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    maxStockLevel: {
      type: Number,
      min: 0,
    },
    unitCost: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    supplier: {
      type: mongoose.Schema.ObjectId,
      ref: 'Supplier',
    },
    expiryDate: Date,
    batchNumber: { type: String, trim: true, maxlength: 100 },
    location: { type: String, trim: true, maxlength: 100 },
    lastRestockedAt: Date,
    movements: {
      type: [stockMovementSchema],
      default: [],
    },
    createdBy: {
      type: mongoose.Schema.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

inventoryItemSchema.index({ category: 1, name: 1 });
inventoryItemSchema.index({ currentStock: 1, minStockLevel: 1 });
inventoryItemSchema.index({ expiryDate: 1 });

inventoryItemSchema.virtual('isLowStock').get(function () {
  return this.currentStock <= this.minStockLevel;
});

module.exports = mongoose.model('InventoryItem', inventoryItemSchema);
