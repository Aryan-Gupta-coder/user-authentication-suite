import env from '../config/env.js';

/**
 * Mock Email Service.
 * Simulates sending transactional emails (Registration verification and Password resets)
 * by printing formatted details directly to the server terminal console.
 * This ensures the project runs locally out-of-the-box with zero SMTP setup.
 */
class EmailService {
  /**
   * Mock sending an email verification link.
   * 
   * @param {string} email - Recipient email address
   * @param {string} token - Verification token
   */
  async sendVerificationEmail(email, token) {
    const verificationUrl = `http://localhost:${env.port}/api/auth/verify-email?token=${token}`;
    
    console.log('\n✉️  [MOCK EMAIL SENT]');
    console.log('========================================================================');
    console.log(`To:      ${email}`);
    console.log('Subject: Welcome! Please verify your email address');
    console.log('Body:    Thank you for registering. Please activate your account by');
    console.log('         visiting the link below:');
    console.log(`         👉 ${verificationUrl}`);
    console.log('========================================================================\n');
  }

  /**
   * Mock sending a password reset link.
   * 
   * @param {string} email - Recipient email address
   * @param {string} token - Password reset token
   */
  async sendPasswordResetEmail(email, token) {
    const resetUrl = `http://localhost:${env.port}/api/auth/reset-password?token=${token}`;
    
    console.log('\n✉️  [MOCK EMAIL SENT]');
    console.log('========================================================================');
    console.log(`To:      ${email}`);
    console.log('Subject: Password Reset Request');
    console.log('Body:    We received a request to reset your account password.');
    console.log('         To complete this request, use the verification link below:');
    console.log(`         👉 ${resetUrl}`);
    console.log('         (This link is valid for 1 hour.)');
    console.log('========================================================================\n');
  }
}

export default new EmailService();
