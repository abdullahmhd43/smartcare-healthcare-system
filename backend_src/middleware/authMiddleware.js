const { verifyAccessToken } = require('../utils/jwtUtils');
const { errorResponse } = require('../utils/responseUtils');
const db = require('../config/db');
const logger = require('../utils/logger');

/**
 * Verify JWT token middleware
 */
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return errorResponse(res, 'Access denied. No token provided.', 401);
    }

    const token = authHeader.substring(7);
    const decoded = verifyAccessToken(token);

    if (!decoded) {
      return errorResponse(res, 'Invalid or expired token. Please login again.', 401);
    }

    // Verify user still exists and is active
    const [users] = await db.execute(
      'SELECT id, name, email, role, is_active FROM users WHERE id = ?',
      [decoded.id]
    );

    if (!users.length || !users[0].is_active) {
      return errorResponse(res, 'Account not found or deactivated.', 401);
    }

    req.user = users[0];
    next();
  } catch (error) {
    logger.error('Auth middleware error:', error.message);
    return errorResponse(res, 'Authentication failed.', 401);
  }
};

/**
 * Role-based access control middleware
 * Usage: authorize('admin', 'doctor')
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return errorResponse(res, 'Authentication required.', 401);
    }
    if (!roles.includes(req.user.role)) {
      return errorResponse(
        res,
        `Access denied. Required role: ${roles.join(' or ')}. Your role: ${req.user.role}`,
        403
      );
    }
    next();
  };
};

/**
 * Optional auth - doesn't fail if no token
 */
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      const decoded = verifyAccessToken(token);
      if (decoded) {
        const [users] = await db.execute(
          'SELECT id, name, email, role, is_active FROM users WHERE id = ?',
          [decoded.id]
        );
        if (users.length && users[0].is_active) {
          req.user = users[0];
        }
      }
    }
    next();
  } catch (error) {
    next();
  }
};

module.exports = { authenticate, authorize, optionalAuth };
