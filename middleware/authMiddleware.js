import User from '../models/User.js';
import { verifyAccessToken } from '../utils/jwtHelper.js';
import { UnauthorizedError, ForbiddenError } from '../utils/customError.js';

/**
 * Authentication Middleware.
 * Secures routes by extracting and validating the JWT Access Token.
 * Supports token extraction from:
 * 1. Authorization Header (Bearer <token>)
 * 2. HTTP-Only Cookie (accessToken)
 */
export const authenticate = async (req, res, next) => {
  try {
    let token;

    // 1. Try to get token from Authorization Header
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    }
    
    // 2. Fallback: Try to get token from HTTP-only cookies
    if (!token && req.cookies) {
      token = req.cookies.accessToken;
    }

    if (!token) {
      throw new UnauthorizedError('Access denied. No token provided.');
    }

    // Verify token validity
    const decoded = verifyAccessToken(token);

    // Retrieve user associated with the token
    const user = await User.findByPk(decoded.sub);
    if (!user) {
      throw new UnauthorizedError('The user belonging to this token no longer exists.');
    }

    // Attach verified user and token claims to request
    req.user = user;
    next();
  } catch (error) {
    // Forward token validation issues as 401 Unauthorized errors
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      next(new UnauthorizedError(error.message));
    } else {
      next(error);
    }
  }
};

/**
 * Role-Based Access Control Middleware.
 * Restricts route access to specific roles.
 * Must be executed AFTER the 'authenticate' middleware.
 * 
 * @param {...string} roles - Allowed user roles (e.g. 'ADMIN', 'USER')
 */
export const restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required.'));
    }

    if (!roles.includes(req.user.role)) {
      return next(new ForbiddenError('You do not have permission to perform this action.'));
    }

    next();
  };
};
