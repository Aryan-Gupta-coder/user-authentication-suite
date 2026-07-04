import jwt from 'jsonwebtoken';
import env from '../config/env.js';

/**
 * Generate a short-lived JSON Web Token for authentication.
 * Payload includes the user ID, email, and role.
 * 
 * @param {Object} user - User database model instance or plain object
 * @returns {string} Signed JWT Access Token
 */
export const generateAccessToken = (user) => {
  return jwt.sign(
    { 
      sub: user.id, 
      email: user.email, 
      role: user.role 
    },
    env.jwtAccessSecret,
    { expiresIn: env.jwtAccessExpiration }
  );
};

/**
 * Generate a long-lived JSON Web Token for session refresh.
 * Payload only contains the user ID.
 * 
 * @param {Object} user - User database model instance or plain object
 * @returns {string} Signed JWT Refresh Token
 */
export const generateRefreshToken = (user) => {
  return jwt.sign(
    { 
      sub: user.id 
    },
    env.jwtRefreshSecret,
    { expiresIn: env.jwtRefreshExpiration }
  );
};

/**
 * Verify the authenticity of an Access Token.
 * 
 * @param {string} token - JWT Access Token string
 * @returns {Object} Decoded payload if token is valid
 * @throws {Error} if token is invalid or expired
 */
export const verifyAccessToken = (token) => {
  return jwt.verify(token, env.jwtAccessSecret);
};

/**
 * Verify the authenticity of a Refresh Token.
 * 
 * @param {string} token - JWT Refresh Token string
 * @returns {Object} Decoded payload if token is valid
 * @throws {Error} if token is invalid or expired
 */
export const verifyRefreshToken = (token) => {
  return jwt.verify(token, env.jwtRefreshSecret);
};
