import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import env from './config/env.js';
import apiRouter from './routes/index.js';
import errorMiddleware from './middleware/errorMiddleware.js';
import { apiLimiter } from './middleware/rateLimiter.js';
import { NotFoundError } from './utils/customError.js';

import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// =========================================================================
// Global Middlewares
// =========================================================================

// 1. Secure HTTP Headers with Helmet (Configure Content Security Policy to allow inline styles/scripts for our static frontend)
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'", "https://cdn.jsdelivr.net"],
        scriptSrcAttr: ["'self'", "'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://cdn.jsdelivr.net"],
        fontSrc: ["'self'", "https://fonts.gstatic.com", "https://cdn.jsdelivr.net"],
        connectSrc: ["'self'", "ws://localhost:*", "http://localhost:*"]
      }
    }
  })
);

// 2. Enable Cross-Origin Resource Sharing (CORS)
app.use(cors({
  origin: env.corsOrigin === '*' ? true : env.corsOrigin,
  credentials: true, // Allow cookie exchange
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// 3. Parse incoming request bodies as JSON (limited to 10kb to prevent DDoS payloads)
app.use(express.json({ limit: '10kb' }));

// 4. Parse cookies from headers (useful for secure HTTP-only refresh tokens)
app.use(cookieParser());

// 5. Serve Static Web Frontend Files from /public
app.use(express.static(path.join(__dirname, 'public')));

// 6. Apply general API Rate Limiting to prevent high load / DDoS
app.use('/api', apiLimiter);

// =========================================================================
// API Routes
// =========================================================================

// API status endpoint
app.get('/api/status', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'Welcome to the User Authentication Suite Backend API!',
    environment: env.nodeEnv
  });
});

// Main router containing authentication and user endpoints
app.use('/api', apiRouter);

// =========================================================================
// Unhandled Route Handler (404)
// =========================================================================
app.all('*', (req, res, next) => {
  next(new NotFoundError(`Cannot find requested route ${req.originalUrl} on this server.`));
});

// =========================================================================
// Centralized Error Handling Middleware
// =========================================================================
app.use(errorMiddleware);

export default app;
