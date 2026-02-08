const mongoose = require('mongoose');

const saleItemSchema = new mongoose.Schema({
  menuItem: {
    type: mongoose.Schema.ObjectId,
    ref: 'MenuItem',
    required: true
  },
  name: {
    type: String,
    required: true
  },
  category: {
    type: String,
    required: true
  },
  quantity: {
    type: Number,
    required: true,
    min: [1, 'Quantity must be at least 1']
  },
  unitPrice: {
    type: Number,
    required: true,
    min: [0, 'Unit price cannot be negative']
  },
  totalPrice: {
    type: Number,
    required: true,
    min: [0, 'Total price cannot be negative']
  },
  addOns: [{
    name: String,
    price: Number
  }]
}, { _id: false });

const saleSchema = new mongoose.Schema({
  date: {
    type: Date,
    required: true,
    default: Date.now
  },
  orderId: {
    type: mongoose.Schema.ObjectId,
    ref: 'Order',
    required: true
  },
  orderNumber: {
    type: String,
    required: true
  },
  customer: {
    type: mongoose.Schema.ObjectId,
    ref: 'Customer'
  },
  type: {
    type: String,
    enum: ['dine_in', 'takeaway', 'delivery'],
    required: true
  },
  paymentMethod: {
    type: String,
    enum: ['cash', 'card', 'wallet', 'online'],
    required: true
  },
  items: [saleItemSchema],
  subtotal: {
    type: Number,
    required: true,
    min: [0, 'Subtotal cannot be negative']
  },
  tax: {
    type: Number,
    default: 0,
    min: [0, 'Tax cannot be negative']
  },
  discount: {
    type: Number,
    default: 0,
    min: [0, 'Discount cannot be negative']
  },
  total: {
    type: Number,
    required: true,
    min: [0, 'Total cannot be negative']
  },
  profit: {
    type: Number,
    default: 0
  },
  costOfGoods: {
    type: Number,
    default: 0,
    min: [0, 'Cost of goods cannot be negative']
  },
  createdBy: {
    type: mongoose.Schema.ObjectId,
    ref: 'User',
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
saleSchema.index({ date: -1 });
saleSchema.index({ type: 1, date: -1 });
saleSchema.index({ paymentMethod: 1, date: -1 });
saleSchema.index({ 'items.menuItem': 1 });

// Virtual for profit margin
saleSchema.virtual('profitMargin').get(function() {
  if (this.total === 0) return 0;
  return ((this.profit / this.total) * 100).toFixed(2);
});

// Pre-save middleware to calculate profit
saleSchema.pre('save', async function(next) {
  // Calculate cost of goods based on inventory items used
  // This would typically involve looking up inventory costs
  // For now, we'll set a placeholder calculation
  this.costOfGoods = this.subtotal * 0.3; // Assume 30% COGS
  this.profit = this.total - this.costOfGoods;
  next();
});

// Static method to get sales by date range
saleSchema.statics.getSalesByDateRange = function(startDate, endDate, type = null) {
  const query = {
    date: { $gte: startDate, $lte: endDate }
  };
  if (type) {
    query.type = type;
  }
  return this.find(query).populate('customer', 'name').sort({ date: -1 });
};

// Static method to get daily sales summary
saleSchema.statics.getDailySummary = function(date) {
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(date);
  endOfDay.setHours(23, 59, 59, 999);

  return this.aggregate([
    {
      $match: {
        date: { $gte: startOfDay, $lte: endOfDay }
      }
    },
    {
      $group: {
        _id: null,
        totalSales: { $sum: '$total' },
        totalOrders: { $sum: 1 },
        totalProfit: { $sum: '$profit' },
        dineIn: {
          $sum: { $cond: [{ $eq: ['$type', 'dine_in'] }, 1, 0] }
        },
        takeaway: {
          $sum: { $cond: [{ $eq: ['$type', 'takeaway'] }, 1, 0] }
        },
        delivery: {
          $sum: { $cond: [{ $eq: ['$type', 'delivery'] }, 1, 0] }
        },
        cash: {
          $sum: { $cond: [{ $eq: ['$paymentMethod', 'cash'] }, '$total', 0] }
        },
        card: {
          $sum: { $cond: [{ $eq: ['$paymentMethod', 'card'] }, '$total', 0] }
        },
        wallet: {
          $sum: { $cond: [{ $eq: ['$paymentMethod', 'wallet'] }, '$total', 0] }
        }
      }
    }
  ]);
};

// Static method to get best selling items
saleSchema.statics.getBestSellingItems = function(startDate, endDate, limit = 10) {
  return this.aggregate([
    {
      $match: {
        date: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $unwind: '$items'
    },
    {
      $group: {
        _id: '$items.menuItem',
        name: { $first: '$items.name' },
        category: { $first: '$items.category' },
        totalQuantity: { $sum: '$items.quantity' },
        totalRevenue: { $sum: '$items.totalPrice' },
        orderCount: { $sum: 1 }
      }
    },
    {
      $sort: { totalQuantity: -1 }
    },
    {
      $limit: limit
    }
  ]);
};

module.exports = mongoose.model('Sale', saleSchema);
