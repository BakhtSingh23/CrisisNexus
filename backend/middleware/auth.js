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
 * ============================================
 * AUTHENTICATION MIDDLEWARE
 * ============================================
 * Verifies JWT token and attaches user to request
 */
exports.protect = async (req, res, next) => {
  try {
    let token;

    // 1. Extract token from Authorization header
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }
    // Fallback: check cookies
    else if (req.cookies.token) {
      token = req.cookies.token;
    }

    // 2. Check if token exists
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized to access this route'
      });
    }

    // 3. Verify token
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // 4. Get user from token payload
      let user;
      if (isMongoDBAvailable()) {
        user = await User.findById(decoded.id);
      } else {
        user = await jsonUserDB.findUserById(decoded.id);
      }

      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'User not found'
        });
      }

      // 5. Check if user account is active
      if (user.accountStatus !== 'active') {
        return res.status(403).json({
          success: false,
          message: 'Account is not active'
        });
      }

      // 6. Check if password was changed after token was issued (MongoDB only)
      if (isMongoDBAvailable() && user.changedPasswordAfter && user.changedPasswordAfter(decoded.iat)) {
        return res.status(401).json({
          success: false,
          message: 'Password recently changed. Please login again'
        });
      }

      // 7. Attach user to request object
      req.user = user;
      next();

    } catch (error) {
      // Token verification failed
      if (error.name === 'JsonWebTokenError') {
        return res.status(401).json({
          success: false,
          message: 'Invalid token'
        });
      }
      if (error.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          message: 'Token expired'
        });
      }
      throw error;
    }

  } catch (error) {
    console.error('Authentication error:', error);
    return res.status(500).json({
      success: false,
      message: 'Authentication error'
    });
  }
};

/**
 * ============================================
 * ROLE-BASED AUTHORIZATION MIDDLEWARE
 * ============================================
 * Restricts access based on user roles
 * 
 * @param {...string} roles - Allowed roles (e.g., 'authority', 'paramedic')
 * @returns {Function} Middleware function
 * 
 * Usage:
 *   router.post('/route', protect, authorize('authority', 'paramedic'), controller)
 */
exports.authorize = (...roles) => {
  return (req, res, next) => {
    // 1. Check if user exists on request (should be attached by protect middleware)
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized to access this route'
      });
    }

    // 2. Check if user's role is in allowed roles
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Required role: ${roles.join(' or ')}`
      });
    }

    // 3. User is authorized, continue
    next();
  };
};

/**
 * ============================================
 * OPTIONAL AUTHENTICATION MIDDLEWARE
 * ============================================
 * Attaches user if token exists, but doesn't block if not
 * Useful for routes that work differently for authenticated vs anonymous users
 */
exports.optionalAuth = async (req, res, next) => {
  try {
    let token;

    // Extract token
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies.token) {
      token = req.cookies.token;
    }

    // If no token, continue without user
    if (!token) {
      req.user = null;
      return next();
    }

    // Verify and attach user if token exists
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      let user;
      if (isMongoDBAvailable()) {
        user = await User.findById(decoded.id);
      } else {
        user = await jsonUserDB.findUserById(decoded.id);
      }
      
      if (user && user.accountStatus === 'active') {
        req.user = user;
      } else {
        req.user = null;
      }
    } catch (error) {
      // Invalid token, but that's okay for optional auth
      req.user = null;
    }

    next();
  } catch (error) {
    console.error('Optional auth error:', error);
    req.user = null;
    next();
  }
};

/**
 * ============================================
 * OWNERSHIP VERIFICATION MIDDLEWARE
 * ============================================
 * Checks if the authenticated user owns the resource
 * Useful for ensuring users can only access their own data
 * 
 * @param {string} resourceParam - Parameter name containing resource owner ID
 * @returns {Function} Middleware function
 * 
 * Usage:
 *   router.put('/users/:userId', protect, checkOwnership('userId'), controller)
 */
exports.checkOwnership = (resourceParam = 'id') => {
  return (req, res, next) => {
    // Get resource owner ID from params or body
    const resourceOwnerId = req.params[resourceParam] || req.body[resourceParam];

    // Check if user owns the resource
    if (req.user.id !== resourceOwnerId && req.user.role !== 'authority') {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to access this resource'
      });
    }

    next();
  };
};

/**
 * ============================================
 * VERIFY ACCOUNT STATUS MIDDLEWARE
 * ============================================
 * Additional check to ensure account is in good standing
 * Can be used after protect middleware for sensitive operations
 */
exports.verifyAccountStatus = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required'
    });
  }

  const allowedStatuses = ['active'];
  
  if (!allowedStatuses.includes(req.user.accountStatus)) {
    return res.status(403).json({
      success: false,
      message: `Account status is ${req.user.accountStatus}. Contact support for assistance`
    });
  }

  next();
};