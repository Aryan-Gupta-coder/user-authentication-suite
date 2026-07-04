import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Recreate __dirname equivalent for ES Modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables from the root .env file
dotenv.config({ path: path.join(__dirname, '../.env') });

/**
 * Environment configuration object.
 * Extracts, validates, and provides sensible defaults for environment variables.
 */
const env = {
  // Application Server Port
  port: parseInt(process.env.PORT || '5000', 10),

  // Application Running Environment (development/production)
  nodeEnv: process.env.NODE_ENV || 'development',

  // JWT Secret Keys - Critical for signing tokens.
  // Warning logs will be output on startup if default insecure keys are used.
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET || 'default_insecure_access_secret_key_19385928',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'default_insecure_refresh_secret_key_28481938',

  // JWT Expiration durations (expressed inzeit formats, e.g. '15m', '7d')
  jwtAccessExpiration: process.env.JWT_ACCESS_EXPIRATION || '15m',
  jwtRefreshExpiration: process.env.JWT_REFRESH_EXPIRATION || '7d',

  // CORS Access-Control-Allow-Origin
  corsOrigin: process.env.CORS_ORIGIN || '*'
};

// Check for missing critical environment variables in production
if (env.nodeEnv === 'production') {
  if (!process.env.JWT_ACCESS_SECRET || !process.env.JWT_REFRESH_SECRET) {
    console.warn(
      'WARNING: JWT access/refresh secrets are not set in environment variables! Using default fallback keys is highly insecure in production.'
    );
  }
}

export default env;
