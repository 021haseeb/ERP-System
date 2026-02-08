const express = require('express');

const {
  register,
  login,
  logout,
  getMe,
  updatePassword,
  updateProfile,
} = require('../controllers/authController');

const { protect } = require('../middleware/auth');
const {
  validateUserRegistration,
  validateUserLogin,
  validatePasswordChange,
} = require('../middleware/validation');

const router = express.Router();

// Public
router.post('/register', validateUserRegistration, register);
router.post('/login', validateUserLogin, login);

// Private
router.post('/logout', protect, logout);
router.get('/me', protect, getMe);
router.put('/updatepassword', protect, validatePasswordChange, updatePassword);
router.put('/updateprofile', protect, updateProfile);

module.exports = router;
