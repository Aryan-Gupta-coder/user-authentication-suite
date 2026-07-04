import authService from '../services/authService.js';
import env from '../config/env.js';
import { logSecurityEvent } from '../utils/securityLogger.js';

// Configuration helper for secure, HTTP-only cookies
const cookieOptions = {
  httpOnly: true,
  secure: env.nodeEnv === 'production', // Only send over HTTPS in production
  sameSite: 'lax',
  path: '/'
};

/**
 * AuthController
 * Coordinates HTTP requests for authentication flows.
 * Handles setting and clearing secure HTTP-only cookies for web security.
 */
class AuthController {
  /**
   * Handle user registration.
   */
  register = async (req, res, next) => {
    try {
      const { user, verificationToken } = await authService.register(req.body);
      res.status(201).json({
        status: 'success',
        message: 'Registration successful! Please verify your email address.',
        data: {
          user,
          devLink: `http://localhost:${env.port}/api/auth/verify-email?token=${verificationToken}`
        }
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Handle email verification.
   */
  verifyEmail = async (req, res, next) => {
    try {
      const token = req.query.token || req.body.token;
      const user = await authService.verifyEmail(token);
      
      await logSecurityEvent(user.id, 'EMAIL_VERIFIED', req);

      // Simple HTML verification landing or JSON response
      res.status(200).json({
        status: 'success',
        message: 'Your email has been verified successfully. You can now log in.'
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Handle user login.
   * Generates tokens and writes them as secure cookies.
   */
  login = async (req, res, next) => {
    try {
      const { loginIdentifier, password } = req.body;
      const { user, accessToken, refreshToken } = await authService.login(loginIdentifier, password);

      await logSecurityEvent(user.id, 'LOGIN_SUCCESS', req);

      // Set Access Token cookie (valid for 15 minutes)
      res.cookie('accessToken', accessToken, {
        ...cookieOptions,
        maxAge: 15 * 60 * 1000 // 15 minutes in milliseconds
      });

      // Set Refresh Token cookie (valid for 7 days)
      res.cookie('refreshToken', refreshToken, {
        ...cookieOptions,
        maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days in milliseconds
      });

      res.status(200).json({
        status: 'success',
        message: 'Logged in successfully.',
        data: {
          user,
          accessToken, // Return in body for API clients
          refreshToken // Return in body for API clients
        }
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Refresh session tokens using refresh-token rotation.
   */
  refresh = async (req, res, next) => {
    try {
      // Look for token in cookies first, fallback to request body
      const oldRefreshToken = req.cookies.refreshToken || req.body.refreshToken;
      
      const { accessToken, refreshToken } = await authService.refresh(oldRefreshToken);

      // Set updated Access Token cookie
      res.cookie('accessToken', accessToken, {
        ...cookieOptions,
        maxAge: 15 * 60 * 1000
      });

      // Set updated Refresh Token cookie (rotation)
      res.cookie('refreshToken', refreshToken, {
        ...cookieOptions,
        maxAge: 7 * 24 * 60 * 60 * 1000
      });

      res.status(200).json({
        status: 'success',
        message: 'Token refreshed successfully.',
        data: {
          accessToken,
          refreshToken
        }
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Log out user and clear authentication cookies.
   */
  logout = async (req, res, next) => {
    try {
      const refreshToken = req.cookies.refreshToken || req.body.refreshToken;
      
      if (refreshToken) {
        await authService.logout(refreshToken);
      }

      // Clear cookies on client side
      res.clearCookie('accessToken', { path: '/' });
      res.clearCookie('refreshToken', { path: '/' });

      res.status(200).json({
        status: 'success',
        message: 'Logged out successfully.'
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Handle requests for password reset link.
   */
  forgotPassword = async (req, res, next) => {
    try {
      const { email } = req.body;
      const resetToken = await authService.forgotPassword(email);
      
      res.status(200).json({
        status: 'success',
        message: 'If a matching account exists, a password reset link has been generated.',
        data: resetToken ? {
          devLink: `http://localhost:${env.port}/?token=${resetToken}`
        } : {}
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Reset password using a reset token.
   */
  resetPassword = async (req, res, next) => {
    try {
      const token = req.query.token || req.body.token;
      const { password } = req.body;
      
      const user = await authService.resetPassword(token, password);

      await logSecurityEvent(user.id, 'PASSWORD_RESET_COMPLETED', req);

      res.status(200).json({
        status: 'success',
        message: 'Your password has been reset successfully. You can now log in with your new password.'
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Send passwordless magic login link.
   */
  requestMagicLink = async (req, res, next) => {
    try {
      const { emailOrUsername } = req.body;
      const token = await authService.requestMagicLink(emailOrUsername);
      res.status(200).json({
        status: 'success',
        message: 'If a verified account exists, a magic login link has been generated.',
        data: {
          devLink: `http://localhost:${env.port}/?magicToken=${token}`
        }
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Verify magic login link token.
   */
  verifyMagicLink = async (req, res, next) => {
    try {
      const token = req.query.token || req.body.token;
      const { user, accessToken, refreshToken } = await authService.verifyMagicLink(token);

      await logSecurityEvent(user.id, 'LOGIN_MAGIC_LINK_SUCCESS', req);

      // Set Access Token cookie
      res.cookie('accessToken', accessToken, {
        ...cookieOptions,
        maxAge: 15 * 60 * 1000
      });

      // Set Refresh Token cookie
      res.cookie('refreshToken', refreshToken, {
        ...cookieOptions,
        maxAge: 7 * 24 * 60 * 60 * 1000
      });

      res.status(200).json({
        status: 'success',
        message: 'Logged in successfully via magic link.',
        data: {
          user,
          accessToken,
          refreshToken
        }
      });
    } catch (error) {
      next(error);
    }
  };
}

export default new AuthController();
