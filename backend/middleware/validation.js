const { body, param, query, validationResult } = require('express-validator');

// Handle validation errors
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array()
    });
  }
  next();
};

// User validation rules
const validateUserRegistration = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters'),
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long'),
  body('role')
    .optional()
    .isIn(['admin', 'manager', 'cashier', 'kitchen_staff', 'delivery_rider', 'accountant'])
    .withMessage('Invalid role specified'),
  handleValidationErrors
];

const validateUserLogin = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('password')
    .notEmpty()
    .withMessage('Password is required'),
  handleValidationErrors
];

const validatePasswordChange = [
  body('currentPassword')
    .notEmpty()
    .withMessage('Current password is required'),
  body('newPassword')
    .isLength({ min: 6 })
    .withMessage('New password must be at least 6 characters long'),
  handleValidationErrors
];

// Order validation rules
const validateOrderCreation = [
  body('customer.name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Customer name must be between 2 and 100 characters'),
  body('customer.phone')
    .optional()
    .matches(/^\+?[\d\s\-\(\)]+$/)
    .withMessage('Please provide a valid phone number'),
  body('customer.email')
    .optional()
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('type')
    .isIn(['dine_in', 'takeaway', 'delivery'])
    .withMessage('Order type must be dine_in, takeaway, or delivery'),
  body('items')
    .isArray({ min: 1 })
    .withMessage('Order must contain at least one item'),
  body('items.*.menuItem')
    .isMongoId()
    .withMessage('Invalid menu item ID'),
  body('items.*.quantity')
    .isInt({ min: 1 })
    .withMessage('Quantity must be at least 1'),
  body('items.*.price')
    .isFloat({ min: 0 })
    .withMessage('Price must be a positive number'),
  body('payment.method')
    .isIn(['cash', 'card', 'wallet', 'online'])
    .withMessage('Invalid payment method'),
  body('tableNumber')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Table number must be a positive integer'),
  handleValidationErrors
];

const validateOrderUpdate = [
  param('id')
    .isMongoId()
    .withMessage('Invalid order ID'),
  body('status')
    .optional()
    .isIn(['pending', 'confirmed', 'preparing', 'ready', 'completed', 'cancelled'])
    .withMessage('Invalid order status'),
  body('notes')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Notes cannot exceed 500 characters'),
  handleValidationErrors
];

// Menu validation rules
const validateMenuItemCreation = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('description')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters'),
  body('category')
    .isIn(['appetizers', 'main_course', 'desserts', 'beverages', 'sides'])
    .withMessage('Invalid category'),
  body('price')
    .isFloat({ min: 0 })
    .withMessage('Price must be a positive number'),
  body('cost')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Cost must be a positive number'),
  body('isAvailable')
    .optional()
    .isBoolean()
    .withMessage('isAvailable must be a boolean'),
  handleValidationErrors
];

const validateMenuItemUpdate = [
  param('id')
    .isMongoId()
    .withMessage('Invalid menu item ID'),
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('description')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters'),
  body('category')
    .optional()
    .isIn(['appetizers', 'main_course', 'desserts', 'beverages', 'sides'])
    .withMessage('Invalid category'),
  body('price')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Price must be a positive number'),
  body('cost')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Cost must be a positive number'),
  body('isAvailable')
    .optional()
    .isBoolean()
    .withMessage('isAvailable must be a boolean'),
  handleValidationErrors
];

// Inventory validation rules
const validateInventoryCreation = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('description')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters'),
  body('category')
    .isIn(['ingredients', 'packaging', 'beverages', 'cleaning', 'equipment'])
    .withMessage('Invalid category'),
  body('unit')
    .isIn(['kg', 'g', 'l', 'ml', 'pieces', 'boxes', 'cans', 'bottles'])
    .withMessage('Invalid unit'),
  body('currentStock')
    .isFloat({ min: 0 })
    .withMessage('Current stock must be a positive number'),
  body('minStockLevel')
    .isFloat({ min: 0 })
    .withMessage('Minimum stock level must be a positive number'),
  body('maxStockLevel')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Maximum stock level must be a positive number'),
  body('unitCost')
    .isFloat({ min: 0 })
    .withMessage('Unit cost must be a positive number'),
  body('supplier')
    .optional()
    .isMongoId()
    .withMessage('Invalid supplier ID'),
  handleValidationErrors
];

const validateInventoryUpdate = [
  param('id')
    .isMongoId()
    .withMessage('Invalid inventory ID'),
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('description')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters'),
  body('category')
    .optional()
    .isIn(['ingredients', 'packaging', 'beverages', 'cleaning', 'equipment'])
    .withMessage('Invalid category'),
  body('unit')
    .optional()
    .isIn(['kg', 'g', 'l', 'ml', 'pieces', 'boxes', 'cans', 'bottles'])
    .withMessage('Invalid unit'),
  body('currentStock')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Current stock must be a positive number'),
  body('minStockLevel')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Minimum stock level must be a positive number'),
  body('maxStockLevel')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Maximum stock level must be a positive number'),
  body('unitCost')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Unit cost must be a positive number'),
  body('supplier')
    .optional()
    .isMongoId()
    .withMessage('Invalid supplier ID'),
  handleValidationErrors
];

// Supplier validation rules
const validateSupplierCreation = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('contactPerson')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Contact person name must be between 2 and 50 characters'),
  body('email')
    .optional()
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('phone')
    .matches(/^\+?[\d\s\-\(\)]+$/)
    .withMessage('Please provide a valid phone number'),
  body('address.street')
    .trim()
    .notEmpty()
    .withMessage('Street address is required'),
  body('address.city')
    .trim()
    .notEmpty()
    .withMessage('City is required'),
  body('address.zipCode')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Zip code is required'),
  body('paymentTerms')
    .optional()
    .isIn(['immediate', '7_days', '15_days', '30_days', '45_days', '60_days'])
    .withMessage('Invalid payment terms'),
  handleValidationErrors
];

const validateSupplierUpdate = [
  param('id')
    .isMongoId()
    .withMessage('Invalid supplier ID'),
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('contactPerson')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Contact person name must be between 2 and 50 characters'),
  body('email')
    .optional()
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('phone')
    .optional()
    .matches(/^\+?[\d\s\-\(\)]+$/)
    .withMessage('Please provide a valid phone number'),
  body('address.street')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Street address is required'),
  body('address.city')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('City is required'),
  body('address.zipCode')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Zip code is required'),
  body('paymentTerms')
    .optional()
    .isIn(['immediate', '7_days', '15_days', '30_days', '45_days', '60_days'])
    .withMessage('Invalid payment terms'),
  handleValidationErrors
];

// Customer validation rules
const validateCustomerCreation = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('email')
    .optional()
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('phone')
    .matches(/^\+?[\d\s\-\(\)]+$/)
    .withMessage('Please provide a valid phone number'),
  body('dateOfBirth')
    .optional()
    .isISO8601()
    .withMessage('Please provide a valid date of birth'),
  body('gender')
    .optional()
    .isIn(['male', 'female', 'other'])
    .withMessage('Invalid gender'),
  handleValidationErrors
];

const validateCustomerUpdate = [
  param('id')
    .isMongoId()
    .withMessage('Invalid customer ID'),
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('email')
    .optional()
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('phone')
    .optional()
    .matches(/^\+?[\d\s\-\(\)]+$/)
    .withMessage('Please provide a valid phone number'),
  body('dateOfBirth')
    .optional()
    .isISO8601()
    .withMessage('Please provide a valid date of birth'),
  body('gender')
    .optional()
    .isIn(['male', 'female', 'other'])
    .withMessage('Invalid gender'),
  handleValidationErrors
];

// Expense validation rules
const validateExpenseCreation = [
  body('description')
    .trim()
    .isLength({ min: 2, max: 200 })
    .withMessage('Description must be between 2 and 200 characters'),
  body('category')
    .isIn(['utilities', 'rent', 'supplies', 'equipment', 'marketing', 'salaries', 'maintenance', 'insurance', 'taxes', 'other'])
    .withMessage('Invalid expense category'),
  body('amount')
    .isFloat({ min: 0.01 })
    .withMessage('Amount must be greater than 0'),
  body('date')
    .isISO8601()
    .withMessage('Please provide a valid date'),
  body('paymentMethod')
    .optional()
    .isIn(['cash', 'card', 'bank_transfer', 'check'])
    .withMessage('Invalid payment method'),
  body('supplier')
    .optional()
    .isMongoId()
    .withMessage('Invalid supplier ID'),
  handleValidationErrors
];

const validateExpenseUpdate = [
  param('id')
    .isMongoId()
    .withMessage('Invalid expense ID'),
  body('description')
    .optional()
    .trim()
    .isLength({ min: 2, max: 200 })
    .withMessage('Description must be between 2 and 200 characters'),
  body('category')
    .optional()
    .isIn(['utilities', 'rent', 'supplies', 'equipment', 'marketing', 'salaries', 'maintenance', 'insurance', 'taxes', 'other'])
    .withMessage('Invalid expense category'),
  body('amount')
    .optional()
    .isFloat({ min: 0.01 })
    .withMessage('Amount must be greater than 0'),
  body('date')
    .optional()
    .isISO8601()
    .withMessage('Please provide a valid date'),
  body('paymentMethod')
    .optional()
    .isIn(['cash', 'card', 'bank_transfer', 'check'])
    .withMessage('Invalid payment method'),
  body('supplier')
    .optional()
    .isMongoId()
    .withMessage('Invalid supplier ID'),
  handleValidationErrors
];

// Generic ID validation
const validateId = [
  param('id')
    .isMongoId()
    .withMessage('Invalid ID format'),
  handleValidationErrors
];

module.exports = {
  validateUserRegistration,
  validateUserLogin,
  validatePasswordChange,
  validateOrderCreation,
  validateOrderUpdate,
  validateMenuItemCreation,
  validateMenuItemUpdate,
  validateInventoryCreation,
  validateInventoryUpdate,
  validateSupplierCreation,
  validateSupplierUpdate,
  validateCustomerCreation,
  validateCustomerUpdate,
  validateExpenseCreation,
  validateExpenseUpdate,
  validateId,
  handleValidationErrors
};
