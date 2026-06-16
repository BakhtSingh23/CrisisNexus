const express = require('express');
const router = express.Router();
const {
  register,
  login,
  logout,
  getMe,
  updateProfile,
  updatePassword,
  forgotPassword,
  resetPassword
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');

/**
 * Authentication Routes
 * Base URL: /api/v1/auth
 */

// Public routes (no authentication required)

/**
 * @route   POST /api/v1/auth/register
 * @desc    Register a new user
 * @access  Public
 * @body    { name, email/phone, password, role }
 */
router.post('/register', register);

/**
 * @route   POST /api/v1/auth/login
 * @desc    Login user and return JWT token
 * @access  Public
 * @body    { email/phone, password }
 */
router.post('/login', login);

/**
 * @route   POST /api/v1/auth/logout
 * @desc    Logout user (clear token)
 * @access  Public
 */
router.post('/logout', logout);

/**
 * @route   POST /api/v1/auth/forgot-password
 * @desc    Send password reset email/SMS
 * @access  Public
 * @body    { email/phone }
 */
router.post('/forgot-password', forgotPassword);

/**
 * @route   PUT /api/v1/auth/reset-password/:resetToken
 * @desc    Reset password using reset token
 * @access  Public
 * @body    { password }
 */
router.put('/reset-password/:resetToken', resetPassword);

// Protected routes (authentication required)

/**
 * @route   GET /api/v1/auth/me
 * @desc    Get current logged in user
 * @access  Private
 */
router.get('/me', protect, getMe);

/**
 * @route   PUT /api/v1/auth/update-profile
 * @desc    Update user profile
 * @access  Private
 * @body    { name, email, phone }
 */
router.put('/update-profile', protect, updateProfile);

/**
 * @route   PUT /api/v1/auth/update-password
 * @desc    Update user password
 * @access  Private
 * @body    { currentPassword, newPassword }
 */
router.put('/update-password', protect, updatePassword);

module.exports = router;