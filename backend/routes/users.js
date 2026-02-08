const express = require('express');
const { body } = require('express-validator');
const {
  getUsers,
  getUser,
  updateUser,
  deleteUser,
  getActivityLogs
} = require('../controllers/authController');

const { protect, authorize } = require('../middleware/auth');
const { handleValidationErrors } = require('../middleware/validation');

const router = express.Router();

// All routes require authentication
router.use(protect);

// Admin only routes
router.get('/', authorize('admin'), getUsers);

// NOTE: keep this route before '/:id' to avoid being captured by the param route.
router.get('/activity/logs', authorize('admin', 'manager'), getActivityLogs);

router.get('/:id', authorize('admin'), getUser);
router.put('/:id', authorize('admin'), [
  body('name').optional().notEmpty().withMessage('Name cannot be empty'),
  body('email').optional().isEmail().withMessage('Please provide a valid email'),
  body('role').optional().isIn(['admin', 'manager', 'cashier', 'kitchen_staff', 'delivery_rider', 'accountant']),
  body('isActive').optional().isBoolean()
], handleValidationErrors, updateUser);

router.delete('/:id', authorize('admin'), deleteUser);

module.exports = router;
