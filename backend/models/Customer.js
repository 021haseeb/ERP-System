const mongoose = require('mongoose');

const orderHistorySchema = new mongoose.Schema({
  orderId: {
    type: mongoose.Schema.ObjectId,
    ref: 'Order',
    required: true
  },
  date: {
    type: Date,
    default: Date.now
  },
  total: {
    type: Number,
    required: true,
    min: [0, 'Total cannot be negative']
  },
  items: [{
    menuItem: String,
    quantity: Number,
    price: Number
  }],
  status: {
    type: String,
    enum: ['completed', 'cancelled', 'refunded'],
    default: 'completed'
  }
}, { _id: false });

const feedbackSchema = new mongoose.Schema({
  date: {
    type: Date,
    default: Date.now
  },
  rating: {
    type: Number,
    required: true,
    min: [1, 'Rating must be at least 1'],
    max: [5, 'Rating cannot be more than 5']
  },
  comment: {
    type: String,
    maxlength: [1000, 'Comment cannot be more than 1000 characters']
  },
  orderId: {
    type: mongoose.Schema.ObjectId,
    ref: 'Order'
  },
  response: {
    date: Date,
    message: {
      type: String,
      maxlength: [500, 'Response cannot be more than 500 characters']
    },
    respondedBy: {
      type: mongoose.Schema.ObjectId,
      ref: 'User'
    }
  }
}, { _id: false });

const customerSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please add customer name'],
    trim: true,
    maxlength: [100, 'Name cannot be more than 100 characters']
  },
  email: {
    type: String,
    lowercase: true,
    match: [
      /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
      'Please add a valid email'
    ]
  },
  phone: {
    type: String,
    required: [true, 'Please add phone number'],
    unique: true,
    match: [/^\+?[\d\s\-\(\)]+$/, 'Please add a valid phone number']
  },
  address: {
    street: String,
    city: String,
    zipCode: String,
    coordinates: {
      lat: Number,
      lng: Number
    }
  },
  dateOfBirth: Date,
  gender: {
    type: String,
    enum: ['male', 'female', 'other']
  },
  preferences: {
    favoriteItems: [{
      type: mongoose.Schema.ObjectId,
      ref: 'MenuItem'
    }],
    dietaryRestrictions: [{
      type: String,
      enum: ['vegetarian', 'vegan', 'gluten_free', 'dairy_free', 'nut_free', 'halal', 'kosher']
    }],
    spiceLevel: {
      type: String,
      enum: ['mild', 'medium', 'hot', 'extra_hot']
    }
  },
  loyalty: {
    points: {
      type: Number,
      default: 0,
      min: [0, 'Points cannot be negative']
    },
    tier: {
      type: String,
      enum: ['bronze', 'silver', 'gold', 'platinum'],
      default: 'bronze'
    },
    totalSpent: {
      type: Number,
      default: 0,
      min: [0, 'Total spent cannot be negative']
    },
    joinDate: {
      type: Date,
      default: Date.now
    },
    lastActivity: {
      type: Date,
      default: Date.now
    }
  },
  orderHistory: [orderHistorySchema],
  feedback: [feedbackSchema],
  isActive: {
    type: Boolean,
    default: true
  },
  marketingConsent: {
    type: Boolean,
    default: false
  },
  notes: {
    type: String,
    maxlength: [500, 'Notes cannot be more than 500 characters']
  },
  createdBy: {
    type: mongoose.Schema.ObjectId,
    ref: 'User',
    required: true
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

// Indexes
customerSchema.index({ phone: 1 });
customerSchema.index({ email: 1 });
customerSchema.index({ 'loyalty.tier': 1 });
customerSchema.index({ 'loyalty.points': -1 });
customerSchema.index({ isActive: 1 });

// Virtual for age
customerSchema.virtual('age').get(function() {
  if (this.dateOfBirth) {
    const today = new Date();
    const birthDate = new Date(this.dateOfBirth);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  }
  return null;
});

// Virtual for order count
customerSchema.virtual('orderCount').get(function() {
  return this.orderHistory.length;
});

// Virtual for average rating
customerSchema.virtual('averageRating').get(function() {
  if (this.feedback.length === 0) return 0;
  const sum = this.feedback.reduce((acc, fb) => acc + fb.rating, 0);
  return Math.round((sum / this.feedback.length) * 10) / 10;
});

// Pre-save middleware to update loyalty tier
customerSchema.pre('save', function(next) {
  if (this.isModified('loyalty.totalSpent')) {
    if (this.loyalty.totalSpent >= 10000) {
      this.loyalty.tier = 'platinum';
    } else if (this.loyalty.totalSpent >= 5000) {
      this.loyalty.tier = 'gold';
    } else if (this.loyalty.totalSpent >= 2000) {
      this.loyalty.tier = 'silver';
    } else {
      this.loyalty.tier = 'bronze';
    }
  }
  next();
});

// Static method to get active customers
customerSchema.statics.getActiveCustomers = function() {
  return this.find({ isActive: true }).sort({ 'loyalty.lastActivity': -1 });
};

// Static method to get customers by tier
customerSchema.statics.getCustomersByTier = function(tier) {
  return this.find({ 'loyalty.tier': tier, isActive: true }).sort({ 'loyalty.points': -1 });
};

// Instance method to add loyalty points
customerSchema.methods.addLoyaltyPoints = function(points) {
  this.loyalty.points += points;
  this.loyalty.lastActivity = new Date();
  return this.save();
};

// Instance method to redeem points
customerSchema.methods.redeemPoints = function(points) {
  if (this.loyalty.points >= points) {
    this.loyalty.points -= points;
    this.loyalty.lastActivity = new Date();
    return this.save();
  }
  throw new Error('Insufficient loyalty points');
};

module.exports = mongoose.model('Customer', customerSchema);
