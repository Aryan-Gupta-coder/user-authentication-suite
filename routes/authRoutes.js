import { Router } from 'express';
import authController from '../controllers/authController.js';
import { registerValidation, loginValidation, validateRequest } from '../middleware/validator.js';
import { authLimiter } from '../middleware/rateLimiter.js';

const router = Router();

/**
 * @route   POST /api/auth/register
 * @desc    Register a new user account
 * @access  Public
 */
router.post('/register', authLimiter, registerValidation, validateRequest, authController.register);

/**
 * @route   GET/POST /api/auth/verify-email
 * @desc    Verify user email address using token
 * @access  Public
 */
router.get('/verify-email', authController.verifyEmail);
router.post('/verify-email', authController.verifyEmail);

/**
 * @route   POST /api/auth/login
 * @desc    Authenticate user and retrieve tokens
 * @access  Public
 */
router.post('/login', authLimiter, loginValidation, validateRequest, authController.login);

/**
 * @route   POST /api/auth/refresh
 * @desc    Retrieve new Access and Refresh tokens using current Refresh Token
 * @access  Public
 */
router.post('/refresh', authController.refresh);

/**
 * @route   POST /api/auth/logout
 * @desc    Revoke Refresh Token and clear authentication cookies
 * @access  Public
 */
router.post('/logout', authController.logout);

/**
 * @route   POST /api/auth/forgot-password
 * @desc    Submit email to trigger reset link logs
 * @access  Public
 */
router.post('/forgot-password', authLimiter, authController.forgotPassword);

/**
 * @route   POST /api/auth/reset-password
 * @desc    Reset password using reset token
 * @access  Public
 */
router.post('/reset-password', authLimiter, authController.resetPassword);

/**
 * @route   POST /api/auth/magic-link
 * @desc    Request a passwordless magic login link
 * @access  Public
 */
router.post('/magic-link', authLimiter, authController.requestMagicLink);

/**
 * @route   GET/POST /api/auth/magic-login
 * @desc    Log in user using magic token
 * @access  Public
 */
router.get('/magic-login', authController.verifyMagicLink);
router.post('/magic-login', authController.verifyMagicLink);

export default router;
