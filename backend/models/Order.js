const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  menuItem: {
    type: mongoose.Schema.ObjectId,
    ref: 'MenuItem',
    required: true
  },
  quantity: {
    type: Number,
    required: true,
    min: [1, 'Quantity must be at least 1']
  },
  price: {
    type: Number,
    required: true,
    min: [0, 'Price cannot be negative']
  },
  addOns: [{
    name: String,
    price: {
      type: Number,
      min: [0, 'Price cannot be negative']
    }
  }],
  specialInstructions: {
    type: String,
    maxlength: [200, 'Instructions cannot be more than 200 characters']
  }
}, { _id: false });

const orderSchema = new mongoose.Schema({
  orderNumber: {
    type: String,
    unique: true,
    required: true
  },
  customer: {
    name: {
      type: String,
      required: function() { return this.type !== 'dine_in'; },
      trim: true
    },
    phone: {
      type: String,
      match: [/^\+?[\d\s\-\(\)]+$/, 'Please add a valid phone number']
    },
    email: {
      type: String,
      lowercase: true,
      match: [
        /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
        'Please add a valid email'
      ]
    }
  },
  type: {
    type: String,
    enum: ['dine_in', 'takeaway', 'delivery'],
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'preparing', 'ready', 'completed', 'cancelled'],
    default: 'pending'
  },
  items: [orderItemSchema],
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
  payment: {
    method: {
      type: String,
      enum: ['cash', 'card', 'wallet', 'online'],
      required: true
    },
    status: {
      type: String,
      enum: ['pending', 'paid', 'refunded'],
      default: 'pending'
    },
    amount: {
      type: Number,
      required: true,
      min: [0, 'Payment amount cannot be negative']
    },
    transactionId: String,
    paidAt: Date
  },
  delivery: {
    address: {
      street: String,
      city: String,
      zipCode: String,
      coordinates: {
        lat: Number,
        lng: Number
      }
    },
    rider: {
      type: mongoose.Schema.ObjectId,
      ref: 'User'
    },
    estimatedTime: Number, // in minutes
    deliveredAt: Date
  },
  tableNumber: {
    type: Number,
    min: [1, 'Table number must be positive']
  },
  createdBy: {
    type: mongoose.Schema.ObjectId,
    ref: 'User',
    required: true
  },
  preparedBy: {
    type: mongoose.Schema.ObjectId,
    ref: 'User'
  },
  completedAt: Date,
  notes: {
    type: String,
    maxlength: [500, 'Notes cannot be more than 500 characters']
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Index for efficient queries
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ 'customer.phone': 1 });
orderSchema.index({ orderNumber: 1 });

// Pre-save middleware to generate order number
orderSchema.pre('save', async function(next) {
  if (this.isNew && !this.orderNumber) {
    const date = new Date();
    const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
    const count = await mongoose.model('Order').countDocuments({
      createdAt: { $gte: new Date(date.toDateString()) }
    });
    this.orderNumber = `ORD-${dateStr}-${String(count + 1).padStart(4, '0')}`;
  }
  next();
});

// Virtual for order duration
orderSchema.virtual('duration').get(function() {
  if (this.completedAt && this.createdAt) {
    return Math.round((this.completedAt - this.createdAt) / (1000 * 60)); // in minutes
  }
  return null;
});

// Static method to get orders by status
orderSchema.statics.getOrdersByStatus = function(status) {
  return this.find({ status }).populate('createdBy', 'name').sort({ createdAt: -1 });
};

// Instance method to calculate totals
orderSchema.methods.calculateTotals = function(taxRate = 0.1) {
  this.subtotal = this.items.reduce((sum, item) => {
    const itemTotal = item.price * item.quantity;
    const addOnsTotal = item.addOns.reduce((addSum, addOn) => addSum + addOn.price, 0) * item.quantity;
    return sum + itemTotal + addOnsTotal;
  }, 0);

  this.tax = this.subtotal * taxRate;
  this.total = this.subtotal + this.tax - this.discount;
  return this.total;
};

module.exports = mongoose.model('Order', orderSchema);
