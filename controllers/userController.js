import userService from '../services/userService.js';
import { logSecurityEvent } from '../utils/securityLogger.js';
import SecurityLog from '../models/SecurityLog.js';

/**
 * UserController
 * Coordinates user account retrieval, profile updates, password changes,
 * and admin dashboard activities.
 */
class UserController {
  /**
   * Get the profile details of the currently authenticated user.
   */
  getProfile = async (req, res, next) => {
    try {
      // req.user is attached by the 'authenticate' middleware
      res.status(200).json({
        status: 'success',
        data: {
          user: req.user
        }
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Update the profile of the currently authenticated user.
   */
  updateProfile = async (req, res, next) => {
    try {
      const updatedUser = await userService.updateProfile(req.user.id, req.body);
      
      await logSecurityEvent(req.user.id, 'PROFILE_UPDATE', req);

      res.status(200).json({
        status: 'success',
        message: 'Profile updated successfully.',
        data: {
          user: updatedUser
        }
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Change password for the currently authenticated user.
   */
  changePassword = async (req, res, next) => {
    try {
      const { currentPassword, newPassword } = req.body;
      await userService.changePassword(req.user.id, currentPassword, newPassword);
      
      await logSecurityEvent(req.user.id, 'PASSWORD_CHANGE', req);

      res.status(200).json({
        status: 'success',
        message: 'Password changed successfully.'
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Admin-only dashboard: returns all registered users in the system.
   * Leverages Role-Based Access Control.
   */
  adminDashboard = async (req, res, next) => {
    try {
      const users = await userService.getAllUsers();
      res.status(200).json({
        status: 'success',
        message: 'Admin data loaded successfully.',
        data: {
          users
        }
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Fetch all active refresh sessions for the current logged-in user.
   */
  getActiveSessions = async (req, res, next) => {
    try {
      const sessions = await userService.getActiveSessions(req.user.id);
      
      // Sanitise session responses to hide raw JWT signatures (only return ID and dates)
      const formattedSessions = sessions.map(s => ({
        id: s.id,
        createdAt: s.createdAt,
        expiresAt: s.expiresAt,
        // Mock device metadata using expiration length or ID substring as placeholder
        device: s.id.substring(0, 8).toUpperCase()
      }));

      res.status(200).json({
        status: 'success',
        data: {
          sessions: formattedSessions
        }
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Revoke a specific active refresh token session (Logout device).
   */
  revokeSession = async (req, res, next) => {
    try {
      const { id } = req.params;
      await userService.revokeSession(req.user.id, id);
      
      await logSecurityEvent(req.user.id, `SESSION_REVOKED: ${id.substring(0, 8).toUpperCase()}`, req);

      res.status(200).json({
        status: 'success',
        message: 'Session revoked successfully. This device has been logged out.'
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Update a user's role (Admin action).
   */
  updateUserRole = async (req, res, next) => {
    try {
      const { id } = req.params;
      const { role } = req.body;
      const updatedUser = await userService.updateUserRole(req.user.id, id, role);
      
      await logSecurityEvent(id, `ROLE_UPDATED_BY_ADMIN: to ${role}`, req);

      res.status(200).json({
        status: 'success',
        message: `User role updated to ${role} successfully.`,
        data: { user: updatedUser }
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Toggle a user's verification status (Admin action).
   */
  toggleUserVerification = async (req, res, next) => {
    try {
      const { id } = req.params;
      const updatedUser = await userService.toggleUserVerification(id);
      
      await logSecurityEvent(id, `VERIFICATION_TOGGLED_BY_ADMIN: Verified ${updatedUser.isVerified}`, req);

      res.status(200).json({
        status: 'success',
        message: `User verification toggled successfully (Verified: ${updatedUser.isVerified}).`,
        data: { user: updatedUser }
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Delete a user account (Admin action).
   */
  deleteUser = async (req, res, next) => {
    try {
      const { id } = req.params;
      await userService.deleteUser(req.user.id, id);
      
      // Since they are deleted, no need to log under their user ID. We can log under the admin's ID that did the delete.
      await logSecurityEvent(req.user.id, `DELETED_USER_RECORD: ${id}`, req);

      res.status(200).json({
        status: 'success',
        message: 'User account has been deleted successfully.'
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Retrieve security audit logs for the authenticated user.
   */
  getSecurityLogs = async (req, res, next) => {
    try {
      const logs = await SecurityLog.findAll({
        where: { userId: req.user.id },
        order: [['createdAt', 'DESC']],
        limit: 8
      });
      res.status(200).json({
        status: 'success',
        data: { logs }
      });
    } catch (error) {
      next(error);
    }
  };
}

export default new UserController();
