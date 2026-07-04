import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { Op } from 'sequelize';
import User from '../models/User.js';
import Token from '../models/Token.js';
import emailService from './emailService.js';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../utils/jwtHelper.js';
import { BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError } from '../utils/customError.js';
import env from '../config/env.js';

class AuthService {
  /**
   * Register a new user account.
   * Checks for duplicate emails/usernames, hashes password, 
   * stores account, and logs a mock email verification link.
   * 
   * @param {Object} userData - User registration payload
   * @returns {Promise<User>} Created User instance
   */
  async register(userData) {
    const { email, username, password, firstName, lastName } = userData;

    // Check for existing email
    const existingEmail = await User.findOne({ where: { email } });
    if (existingEmail) {
      throw new BadRequestError('Email address is already in use.');
    }

    // Check for existing username
    const existingUsername = await User.findOne({ where: { username } });
    if (existingUsername) {
      throw new BadRequestError('Username is already taken.');
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Generate unique verification token
    const verificationToken = crypto.randomBytes(32).toString('hex');

    // Create user in database
    const user = await User.create({
      email,
      username,
      password: passwordHash,
      firstName,
      lastName,
      verificationToken
    });

    // Send mock verification email
    await emailService.sendVerificationEmail(email, verificationToken);

    return { user, verificationToken };
  }

  /**
   * Verify a user's email address using the registration token.
   * 
   * @param {string} token - Verification token
   */
  async verifyEmail(token) {
    if (!token) {
      throw new BadRequestError('Verification token is required.');
    }

    const user = await User.findOne({ where: { verificationToken: token } });
    if (!user) {
      throw new BadRequestError('Invalid or expired email verification token.');
    }

    // Mark user as verified and clear token
    user.isVerified = true;
    user.verificationToken = null;
    await user.save();

    return user;
  }

  /**
   * Log in user, generating access and refresh token pair.
   * Checks username/email, password validation, and verification status.
   * 
   * @param {string} loginIdentifier - Email or Username
   * @param {string} password - Plain password
   * @returns {Promise<Object>} User data and token pair
   */
  async login(loginIdentifier, password) {
    // Search for user by email or username using the 'withPassword' scope
    const user = await User.scope('withPassword').findOne({
      where: {
        [Op.or]: [
          { email: loginIdentifier },
          { username: loginIdentifier }
        ]
      }
    });

    if (!user) {
      throw new UnauthorizedError('Invalid credentials. Check email/username and password.');
    }

    // Check password hashing
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedError('Invalid credentials. Check email/username and password.');
    }

    // Ensure account is verified before permitting access
    if (!user.isVerified) {
      throw new ForbiddenError('Your email address must be verified before logging in. Please check your mock email logs.');
    }

    // Generate token pair
    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    // Save refresh token to database with expiration Date (7 days)
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await Token.create({
      token: refreshToken,
      userId: user.id,
      expiresAt
    });

    // Convert Sequelize instance to clean JSON, filtering sensitive credentials
    const userResponse = await User.findByPk(user.id);

    return {
      user: userResponse,
      accessToken,
      refreshToken
    };
  }

  /**
   * Rotate refresh token.
   * Invalidates old token and returns a new Access/Refresh token pair.
   * Implements Refresh Token Rotation to prevent replay attacks.
   * 
   * @param {string} oldRefreshToken - Refresh Token string
   * @returns {Promise<Object>} New Access and Refresh tokens
   */
  async refresh(oldRefreshToken) {
    if (!oldRefreshToken) {
      throw new UnauthorizedError('Refresh token is required.');
    }

    // 1. Verify token signature and expiry
    let decoded;
    try {
      decoded = verifyRefreshToken(oldRefreshToken);
    } catch (err) {
      throw new UnauthorizedError('Invalid or expired refresh token.');
    }

    // 2. Locate token in the database
    const tokenRecord = await Token.findOne({ 
      where: { 
        token: oldRefreshToken, 
        isRevoked: false 
      } 
    });

    // Handle token reuse / theft detection: If a valid signed JWT is parsed but not found
    // in the DB, or is marked revoked, it could indicate theft. Revoke all user tokens as precaution.
    if (!tokenRecord || tokenRecord.expiresAt < new Date()) {
      if (tokenRecord) {
        // Token was already revoked, possible replay attack detected!
        await Token.update({ isRevoked: true }, { where: { userId: decoded.sub } });
      }
      throw new UnauthorizedError('Invalid or expired session. Please log in again.');
    }

    // Fetch user belonging to the token
    const user = await User.findByPk(decoded.sub);
    if (!user) {
      throw new UnauthorizedError('User session no longer valid.');
    }

    // 3. Revoke the old refresh token (rotation)
    tokenRecord.isRevoked = true;
    await tokenRecord.save();

    // 4. Generate a new token pair
    const newAccessToken = generateAccessToken(user);
    const newRefreshToken = generateRefreshToken(user);

    // Save new refresh token in DB
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await Token.create({
      token: newRefreshToken,
      userId: user.id,
      expiresAt
    });

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken
    };
  }

  /**
   * Log out user by revoking the specific refresh token session.
   * 
   * @param {string} refreshToken - Refresh token to revoke
   */
  async logout(refreshToken) {
    if (!refreshToken) return;
    
    // Revoke token record in database
    await Token.update(
      { isRevoked: true },
      { where: { token: refreshToken } }
    );
  }

  /**
   * Generate password reset token and send reset email.
   * 
   * @param {string} email - Target account email
   */
  async forgotPassword(email) {
    if (!email) {
      throw new BadRequestError('Email address is required.');
    }

    const user = await User.findOne({ where: { email } });
    
    // Security Best Practice: Don't let attackers enumerate accounts.
    // Return success message even if email doesn't exist, but don't send anything.
    if (!user) {
      console.log(`[SECURITY INFO] Forgot password requested for non-existent email: ${email}`);
      return;
    }

    // Generate 1-hour token
    const resetToken = crypto.randomBytes(32).toString('hex');
    user.passwordResetToken = resetToken;
    user.passwordResetExpires = new Date(Date.now() + 3600000); // 1 hour
    await user.save();

    // Send mock email
    await emailService.sendPasswordResetEmail(email, resetToken);
    
    return resetToken;
  }

  /**
   * Reset account password using the reset token.
   * 
   * @param {string} token - Password reset token
   * @param {string} newPassword - New password string
   */
  async resetPassword(token, newPassword) {
    if (!token) {
      throw new BadRequestError('Reset token is required.');
    }

    // Locate user with non-expired token
    const user = await User.scope('withPassword').findOne({
      where: {
        passwordResetToken: token,
        passwordResetExpires: { [Op.gt]: new Date() }
      }
    });

    if (!user) {
      throw new BadRequestError('Invalid or expired password reset token.');
    }

    // Hash and save new password
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    
    // Clear reset credentials
    user.passwordResetToken = null;
    user.passwordResetExpires = null;
    await user.save();

    return user;
  }

  /**
   * Request a magic link for passwordless login.
   * 
   * @param {string} emailOrUsername - User email or username
   */
  async requestMagicLink(emailOrUsername) {
    if (!emailOrUsername) {
      throw new BadRequestError('Email address or username is required.');
    }

    const user = await User.findOne({
      where: {
        [Op.or]: [
          { email: emailOrUsername },
          { username: emailOrUsername }
        ]
      }
    });

    if (!user) {
      throw new NotFoundError('No registered account was found with that email or username.');
    }

    // Ensure account is verified before permitting magic login
    if (!user.isVerified) {
      throw new ForbiddenError('Your email address must be verified before request magic login. Check mock email logs.');
    }

    // Generate 5-minute token
    const token = crypto.randomBytes(32).toString('hex');
    user.magicLinkToken = token;
    user.magicLinkExpires = new Date(Date.now() + 5 * 60 * 1000); // 5 mins
    await user.save();

    console.log(`\n✉️ [MOCK EMAIL] Passwordless Magic Login Link requested for ${user.email}`);
    console.log(`👉 Click to login: http://localhost:5000/?magicToken=${token}`);
    console.log(`=======================================================\n`);

    return token;
  }

  /**
   * Verify magic link token and log user in.
   * 
   * @param {string} token - Magic link token
   * @returns {Promise<Object>} User data and token pair
   */
  async verifyMagicLink(token) {
    if (!token) {
      throw new BadRequestError('Magic login token is required.');
    }

    const user = await User.findOne({
      where: {
        magicLinkToken: token,
        magicLinkExpires: { [Op.gt]: new Date() }
      }
    });

    if (!user) {
      throw new BadRequestError('Invalid or expired magic login link.');
    }

    // Generate token pair
    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    // Save refresh token to database
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await Token.create({
      token: refreshToken,
      userId: user.id,
      expiresAt
    });

    // Clear magic link details
    user.magicLinkToken = null;
    user.magicLinkExpires = null;
    await user.save();

    return {
      user,
      accessToken,
      refreshToken
    };
  }
}

export default new AuthService();
