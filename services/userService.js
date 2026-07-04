import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Token from '../models/Token.js';
import { NotFoundError, BadRequestError } from '../utils/customError.js';
import { Op } from 'sequelize';

class UserService {
  /**
   * Fetch a user by primary key (ID).
   * Throws a NotFoundError if the user does not exist.
   * 
   * @param {string} id - User UUID
   * @returns {Promise<User>} Database User instance (excluding password/tokens)
   */
  async getUserById(id) {
    const user = await User.findByPk(id);
    if (!user) {
      throw new NotFoundError('User not found.');
    }
    return user;
  }

  /**
   * Update user profile information (firstName and lastName).
   * 
   * @param {string} id - User UUID
   * @param {Object} updateData - Object containing fields to update
   * @returns {Promise<User>} Updated User instance
   */
  async updateProfile(id, updateData) {
    const user = await this.getUserById(id);
    
    // Only permit updating first name and last name
    if (updateData.firstName !== undefined) user.firstName = updateData.firstName;
    if (updateData.lastName !== undefined) user.lastName = updateData.lastName;
    
    await user.save();
    return user;
  }

  /**
   * Change user account password.
   * Validates old password and hashes the new one.
   * 
   * @param {string} id - User UUID
   * @param {string} currentPassword - Current password plain-text
   * @param {string} newPassword - New password plain-text
   */
  async changePassword(id, currentPassword, newPassword) {
    // Retrieve user including password scope (excluded by default)
    const user = await User.scope('withPassword').findByPk(id);
    if (!user) {
      throw new NotFoundError('User not found.');
    }

    // Verify current password match
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      throw new BadRequestError('Incorrect current password.');
    }

    // Hash and save new password
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    await user.save();
    
    return true;
  }

  /**
   * Retrieve active refresh sessions for a specific user.
   * 
   * @param {string} userId - User UUID
   */
  async getActiveSessions(userId) {
    return await Token.findAll({
      where: {
        userId,
        isRevoked: false,
        expiresAt: { [Op.gt]: new Date() }
      },
      order: [['createdAt', 'DESC']],
      attributes: ['id', 'token', 'expiresAt', 'createdAt'] // Only select required fields
    });
  }

  /**
   * Revoke a specific active refresh token session.
   * 
   * @param {string} userId - Owner UUID
   * @param {string} tokenId - Session token record UUID
   */
  async revokeSession(userId, tokenId) {
    const token = await Token.findOne({ where: { id: tokenId, userId } });
    if (!token) {
      throw new NotFoundError('Session session not found or access denied.');
    }
    token.isRevoked = true;
    await token.save();
    return true;
  }

  /**
   * Update user role (Admin command).
   */
  async updateUserRole(adminUserId, targetUserId, newRole) {
    if (adminUserId === targetUserId) {
      throw new BadRequestError('You cannot modify your own administrative role.');
    }
    
    if (!['USER', 'ADMIN'].includes(newRole)) {
      throw new BadRequestError('Invalid role specification.');
    }

    const user = await User.findByPk(targetUserId);
    if (!user) {
      throw new NotFoundError('Target user not found.');
    }

    user.role = newRole;
    await user.save();
    return user;
  }

  /**
   * Toggle email verification state of a user (Admin command).
   */
  async toggleUserVerification(targetUserId) {
    const user = await User.findByPk(targetUserId);
    if (!user) {
      throw new NotFoundError('Target user not found.');
    }

    user.isVerified = !user.isVerified;
    // Clear verification token if manual verification is toggled true
    if (user.isVerified) {
      user.verificationToken = null;
    }
    await user.save();
    return user;
  }

  /**
   * Delete user account completely (Admin command).
   */
  async deleteUser(adminUserId, targetUserId) {
    if (adminUserId === targetUserId) {
      throw new BadRequestError('You cannot delete your own administrative account.');
    }

    const user = await User.findByPk(targetUserId);
    if (!user) {
      throw new NotFoundError('Target user not found.');
    }

    await user.destroy();
    return true;
  }

  /**
   * Fetch all registered users from the database.
   * Accessible only to admin users.
   * 
   * @returns {Promise<User[]>} Array of User instances
   */
  async getAllUsers() {
    return await User.findAll({
      order: [['createdAt', 'DESC']]
    });
  }
}

export default new UserService();
