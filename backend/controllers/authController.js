const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const jsonUserDB = require('../utils/jsonUserDatabase');

// Helper to check if MongoDB is available
const isMongoDBAvailable = () => {
  try {
    return require('mongoose').connection.readyState === 1;
  } catch {
    return false;
  }
};

/**
 * Generate JWT Token
 */
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d'
  });
};

/**
 * Send token response
 */
const sendTokenResponse = (user, statusCode, res) => {
  const token = generateToken(user._id || user.id);
  const options = {
    expires: new Date(Date.now() + (process.env.JWT_COOKIE_EXPIRE || 7) * 24 * 60 * 60 * 1000),
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict'
  };

  const userResponse = {
    id: user._id || user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    accountStatus: user.accountStatus
  };

  res.status(statusCode).json({
    success: true,
    token,
    user: userResponse
  });
};

/**
 * @desc    Register user
 * @route   POST /api/v1/auth/register
 * @access  Public
 */
exports.register = async (req, res) => {
  try {
    const { name, email, phone, password, role } = req.body;

    if (!name || !password) {
      return res.status(400).json({ success: false, message: 'Please provide name and password' });
    }

    if (!email && !phone) {
      return res.status(400).json({ success: false, message: 'Please provide either email or phone number' });
    }

    if (password.length < 8) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters long' });
    }

    let user;
    if (isMongoDBAvailable()) {
      // MongoDB path
      const existingUser = await User.findOne({
        $or: [...(email ? [{ email }] : []), ...(phone ? [{ phone }] : [])]
      });

      if (existingUser) {
        return res.status(400).json({ success: false, message: 'User already exists with this email or phone number' });
      }

      user = await User.create({ name, email, phone, password, role: role || 'citizen' });
      user.lastLogin = Date.now();
      await user.save({ validateBeforeSave: false });
    } else {
      // JSON DB fallback
      user = await jsonUserDB.createUser({
        name,
        email,
        phone,
        password,
        role: role || 'citizen'
      });
    }

    sendTokenResponse(user, 201, res);
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error registering user' });
  }
};

/**
 * @desc    Login user
 * @route   POST /api/v1/auth/login
 * @access  Public
 */
exports.login = async (req, res) => {
  try {
    const { email, phone, password } = req.body;

    if (!password) {
      return res.status(400).json({ success: false, message: 'Please provide password' });
    }

    if (!email && !phone) {
      return res.status(400).json({ success: false, message: 'Please provide email or phone number' });
    }

    let user;
    if (isMongoDBAvailable()) {
      // MongoDB path
      user = await User.findOne({
        $or: [...(email ? [{ email }] : []), ...(phone ? [{ phone }] : [])]
      }).select('+password');

      if (!user) {
        return res.status(401).json({ success: false, message: 'Invalid credentials' });
      }

      const isPasswordMatch = await user.comparePassword(password);
      if (!isPasswordMatch) {
        return res.status(401).json({ success: false, message: 'Invalid credentials' });
      }

      if (user.accountStatus !== 'active') {
        return res.status(403).json({ success: false, message: `Account is ${user.accountStatus}. Please contact administrator.` });
      }

      user.lastLogin = Date.now();
      await user.save({ validateBeforeSave: false });
    } else {
      // JSON DB fallback
      user = await jsonUserDB.findUserByEmail(email || phone);
      if (!user) {
        return res.status(401).json({ success: false, message: 'Invalid credentials' });
      }

      const isPasswordMatch = await jsonUserDB.verifyPassword(password, user.password);
      if (!isPasswordMatch) {
        return res.status(401).json({ success: false, message: 'Invalid credentials' });
      }

      if (user.accountStatus !== 'active') {
        return res.status(403).json({ success: false, message: `Account is ${user.accountStatus}. Please contact administrator.` });
      }

      // Update last login
      await jsonUserDB.updateUser(user._id, { lastLogin: new Date().toISOString() });
    }

    sendTokenResponse(user, 200, res);
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, message: 'Invalid credentials or server error' });
  }
};

exports.logout = async (req, res) => {
  try {
    res.cookie('token', 'none', { expires: new Date(Date.now() + 10 * 1000), httpOnly: true });
    res.status(200).json({ success: true, message: 'Logged out successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Error logging out' });
  }
};

exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    res.status(200).json({ success: true, user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Error getting user' });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const fieldsToUpdate = { name: req.body.name, email: req.body.email, phone: req.body.phone };
    Object.keys(fieldsToUpdate).forEach(key => fieldsToUpdate[key] === undefined && delete fieldsToUpdate[key]);

    const user = await User.findByIdAndUpdate(req.user.id, fieldsToUpdate, { new: true, runValidators: true });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    res.status(200).json({ success: true, message: 'Profile updated successfully', user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Error updating profile' });
  }
};

exports.updatePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'Please provide current and new password' });
    }

    const user = await User.findById(req.user.id).select('+password');
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Current password is incorrect' });
    }

    user.password = newPassword;
    await user.save();
    sendTokenResponse(user, 200, res);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Error updating password' });
  }
};

exports.forgotPassword = async (req, res) => {
  try {
    const { email, phone } = req.body;
    const user = await User.findOne({
      $or: [...(email ? [{ email }] : []), ...(phone ? [{ phone }] : [])]
    });

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const resetToken = crypto.randomBytes(20).toString('hex');
    user.passwordResetToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    user.passwordResetExpires = Date.now() + 10 * 60 * 1000;
    await user.save({ validateBeforeSave: false });

    res.status(200).json({ success: true, message: 'Password reset token generated', resetToken });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const { password } = req.body;
    const resetPasswordToken = crypto.createHash('sha256').update(req.params.resetToken).digest('hex');
    const user = await User.findOne({ passwordResetToken: resetPasswordToken, passwordResetExpires: { $gt: Date.now() } });

    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid or expired reset token' });
    }

    user.password = password;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    sendTokenResponse(user, 200, res);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};