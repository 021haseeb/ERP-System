const mongoose = require('mongoose');

const expenseSchema = new mongoose.Schema(
  {
    description: {
      type: String,
      required: [true, 'Please add a description'],
      trim: true,
      maxlength: 200,
    },
    category: {
      type: String,
      enum: [
        'utilities',
        'rent',
        'supplies',
        'equipment',
        'marketing',
        'salaries',
        'maintenance',
        'insurance',
        'taxes',
        'other',
      ],
      required: true,
      index: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0.01,
    },
    date: {
      type: Date,
      required: true,
      index: true,
    },
    paymentMethod: {
      type: String,
      enum: ['cash', 'card', 'bank_transfer', 'check'],
      default: 'cash',
    },
    supplier: {
      type: mongoose.Schema.ObjectId,
      ref: 'Supplier',
    },
    createdBy: {
      type: mongoose.Schema.ObjectId,
      ref: 'User',
      required: true,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
    },
  },
  { timestamps: true }
);

expenseSchema.index({ date: -1 });

module.exports = mongoose.model('Expense', expenseSchema);
