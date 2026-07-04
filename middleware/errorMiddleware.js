import env from '../config/env.js';

/**
 * Express centralized error handling middleware.
 * Intercepts all errors, formats them consistently, and handles 
 * environment-specific details (hides stack trace in production).
 */
const errorMiddleware = (err, req, res, next) => {
  err.statusCode = err.statusCode || 500;
  err.status = err.status || 'error';

  // Handle Sequelize Unique Constraint Errors (e.g. email or username already exists)
  if (err.name === 'SequelizeUniqueConstraintError') {
    err.statusCode = 400;
    err.status = 'fail';
    err.message = err.errors.map(e => `${e.path} already exists`).join(', ');
  }

  // Handle Sequelize Validation Errors
  if (err.name === 'SequelizeValidationError') {
    err.statusCode = 400;
    err.status = 'fail';
    err.message = err.errors.map(e => e.message).join(', ');
  }

  // Handle JWT specific errors for cleaner messages
  if (err.name === 'JsonWebTokenError') {
    err.statusCode = 401;
    err.status = 'fail';
    err.message = 'Invalid token. Please log in again.';
  }

  if (err.name === 'TokenExpiredError') {
    err.statusCode = 401;
    err.status = 'fail';
    err.message = 'Your session has expired. Please log in again.';
  }

  // Development vs Production response formatting
  if (env.nodeEnv === 'development') {
    res.status(err.statusCode).json({
      status: err.status,
      message: err.message,
      stack: err.stack,
      error: err
    });
  } else {
    // Production Mode: Do not leak detailed error stacks to clients
    if (err.isOperational) {
      res.status(err.statusCode).json({
        status: err.status,
        message: err.message
      });
    } else {
      // Log generic system errors internally
      console.error('ERROR 💥:', err);
      
      res.status(500).json({
        status: 'error',
        message: 'Something went wrong on the server.'
      });
    }
  }
};

export default errorMiddleware;
