import SecurityLog from '../models/SecurityLog.js';

/**
 * Utility to write logs to database for tracking profile updates, failed logins, etc.
 * 
 * @param {string} userId - Target User UUID
 * @param {string} action - Action description (e.g. 'LOGIN_SUCCESS', 'PASSWORD_CHANGE')
 * @param {Object} req - Express Request object to extract IP and browser details
 */
export const logSecurityEvent = async (userId, action, req) => {
  try {
    const ipAddress = req ? (req.ip || req.headers['x-forwarded-for'] || '127.0.0.1') : '127.0.0.1';
    
    // Parse user agent to make it readable (e.g., Chrome, Firefox, Safari)
    let userAgent = 'Unknown Browser';
    if (req && req.headers['user-agent']) {
      const ua = req.headers['user-agent'];
      if (ua.includes('Firefox')) userAgent = 'Firefox Browser';
      else if (ua.includes('Chrome')) userAgent = 'Chrome Browser';
      else if (ua.includes('Safari')) userAgent = 'Safari Browser';
      else if (ua.includes('Postman')) userAgent = 'Postman client';
      else userAgent = ua.substring(0, 30); // truncate long strings
    }

    await SecurityLog.create({
      userId,
      action,
      ipAddress,
      userAgent
    });
  } catch (error) {
    console.error('Failed to log security audit event:', error);
  }
};
