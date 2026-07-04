import { Router } from 'express';
import userController from '../controllers/userController.js';
import { authenticate, restrictTo } from '../middleware/authMiddleware.js';
import { updateProfileValidation, changePasswordValidation, validateRequest } from '../middleware/validator.js';

const router = Router();

// Apply authentication middleware to all routes in this file
router.use(authenticate);

/**
 * @route   GET /api/users/profile
 * @desc    Retrieve profile data of authenticated user
 * @access  Private
 */
router.get('/profile', userController.getProfile);

/**
 * @route   PATCH /api/users/profile
 * @desc    Update profile data (firstName, lastName)
 * @access  Private
 */
router.patch('/profile', updateProfileValidation, validateRequest, userController.updateProfile);

/**
 * @route   PUT /api/users/change-password
 * @desc    Change password of authenticated user
 * @access  Private
 */
router.put('/change-password', changePasswordValidation, validateRequest, userController.changePassword);

/**
 * @route   GET /api/users/sessions
 * @desc    Retrieve list of active refresh sessions (devices)
 * @access  Private
 */
router.get('/sessions', userController.getActiveSessions);

/**
 * @route   DELETE /api/users/sessions/:id
 * @desc    Revoke an active refresh session
 * @access  Private
 */
router.delete('/sessions/:id', userController.revokeSession);

/**
 * @route   GET /api/users/security-logs
 * @desc    Retrieve security audit trail logs for user
 * @access  Private
 */
router.get('/security-logs', userController.getSecurityLogs);

/**
 * @route   GET /api/users/admin
 * @desc    Retrieve all registered users (Dashboard data)
 * @access  Private (Admin only)
 */
router.get('/admin', restrictTo('ADMIN'), userController.adminDashboard);

/**
 * @route   PATCH /api/users/admin/users/:id/role
 * @desc    Change role of user
 * @access  Private (Admin only)
 */
router.patch('/admin/users/:id/role', restrictTo('ADMIN'), userController.updateUserRole);

/**
 * @route   PATCH /api/users/admin/users/:id/verify
 * @desc    Toggle manual email verification status
 * @access  Private (Admin only)
 */
router.patch('/admin/users/:id/verify', restrictTo('ADMIN'), userController.toggleUserVerification);

/**
 * @route   DELETE /api/users/admin/users/:id
 * @desc    Delete user account
 * @access  Private (Admin only)
 */
router.delete('/admin/users/:id', restrictTo('ADMIN'), userController.deleteUser);

export default router;
