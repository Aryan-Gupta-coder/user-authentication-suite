# User Authentication Suite

### 🎓 Intern Project Details
- **Intern ID**: CITS5479
- **Full Name**: Aryan Gupta
- **No. of Weeks**: 6 weeks
- **Project Name**: User Authentication Suite
- **Project Scope**: To design, build, and deploy a production-grade, highly secure user authentication and session management suite. This includes custom role-based access control (RBAC), passwordless authentication (Magic Links), token rotation, live security compliance logging (audit trails), and an interactive developer experience console with real-time visual feedback loops.

---

# User Authentication Suite - Backend REST API

A production-grade, secure User Authentication Suite backend built with **Node.js**, **Express**, and **Sequelize ORM** using a file-based **SQLite** database. 

It is designed with modern security practices including:
- **JWT (JSON Web Token) authentication** (Access and Refresh token system).
- **Refresh Token Rotation (RTR)** to prevent replay/hijack attacks.
- **HTTP-Only Cookies** for web clients alongside traditional header authentication.
- **Bcrypt** for secure password hashing.
- **Express-rate-limit** to prevent brute-force attacks on auth endpoints.
- **Express-validator** for request payload input sanitization and verification.
- **Centralized Error Handling** with custom operational errors.

---

## Folder Structure

The project code is neatly organized into specific folders separating concerns:

```
user-authentication-suite/
├── config/
│   ├── db.js                 # SQLite Sequelize database connection
│   └── env.js                # App environment loader and validator
├── controllers/
│   ├── authController.js     # Logic for sign up, login, token refresh, logout
│   └── userController.js     # Logic for profiles and administrative checks
├── middleware/
│   ├── authMiddleware.js     # Authentication and role verification (RBAC)
│   ├── errorMiddleware.js    # Formatted JSON error handler
│   ├── rateLimiter.js        # brute force rate limiting configurations
│   └── validator.js          # Request payload verification rules
├── models/
│   ├── User.js               # User account schema representation
│   └── Token.js              # Active Refresh Token session schema
├── routes/
│   ├── index.js              # Core router mapping API subroutes
│   ├── authRoutes.js         # Routes under /api/auth/*
│   └── userRoutes.js         # Routes under /api/users/*
├── utils/
│   ├── customError.js        # Custom HTTP error classes
│   └── jwtHelper.js          # Helpers for JWT generation/verification
├── .env                      # Local app settings configuration
├── .env.example              # Template settings
├── app.js                    # Core Express app configs and middleware stack
├── package.json              # Script runners and package dependencies
├── server.js                 # Entry point: Syncs DB and starts listener
└── database.sqlite           # SQLite local database file (auto-generated)
```

---

## Tech Stack

1. **Runtime**: Node.js
2. **Framework**: Express.js
3. **Database**: SQLite (file-based, requiring no setup or external server)
4. **ORM**: Sequelize (for schema definition, connection, and migrations)
5. **Security**: bcryptjs, jsonwebtoken, helmet, cors, cookie-parser, express-rate-limit

---

## Quick Start & Setup

### 1. Install Dependencies
In the root directory of the project, run:
```bash
npm install
```

### 2. Configure Environment variables
Create a `.env` file in the root directory (already created automatically for you):
```env
PORT=5000
NODE_ENV=development
JWT_ACCESS_SECRET=your_jwt_access_secret_key_change_me_123456789
JWT_REFRESH_SECRET=your_jwt_refresh_secret_key_change_me_987654321
JWT_ACCESS_EXPIRATION=15m
JWT_REFRESH_EXPIRATION=7d
CORS_ORIGIN=*
```

### 3. Run the Server
To start the application in development mode with automatic reload:
```bash
npm run dev
```

The database (`database.sqlite`) will be created automatically, schemas synced, and the server will listen on `http://localhost:5000`.

---

## API Endpoints Reference

### 🔐 Authentication (`/api/auth`)

| Method | Endpoint | Access | Description | Request Body Parameters |
|:---|:---|:---|:---|:---|
| **POST** | `/api/auth/register` | Public | Registers a user account. Simulates email verification in terminal console. | `email`, `username`, `password`, `firstName`, `lastName` |
| **GET** | `/api/auth/verify-email` | Public | Verifies account. Pass token in query parameters. | `?token=...` |
| **POST** | `/api/auth/login` | Public | Auths credentials, sets cookies, returns tokens. | `loginIdentifier` (email/username), `password` |
| **POST** | `/api/auth/refresh` | Public | Obtains new token pair (refresh token rotation). | `refreshToken` (if not sent via cookie) |
| **POST** | `/api/auth/logout` | Public | Revokes refresh session and clears client cookies. | `refreshToken` (if not sent via cookie) |
| **POST** | `/api/auth/forgot-password` | Public | Generates reset token and prints it to console. | `email` |
| **POST** | `/api/auth/reset-password` | Public | Resets account password using reset token. | `?token=...` (query) and `password` (body) |

---

### 👤 Profile & Management (`/api/users`)

All routes below require authentication. Pass the access token in the **Authorization Header** as `Bearer <access_token>` or via the **accessToken Cookie**.

| Method | Endpoint | Access | Description | Request Body Parameters |
|:---|:---|:---|:---|:---|
| **GET** | `/api/users/profile` | Private | Retrieves profile info of current logged-in user. | *None* |
| **PATCH** | `/api/users/profile` | Private | Updates profile first/last names. | `firstName` (optional), `lastName` (optional) |
| **PUT** | `/api/users/change-password` | Private | Changes account password after verifying current password. | `currentPassword`, `newPassword` |
| **GET** | `/api/users/admin` | Admin | Role check check; lists all registered users in DB. | *None* |

---

## Step-by-Step Testing Guide

Follow this scenario using a rest client (Postman, Thunder Client) or command line `curl` tools:

### Step 1: Register an Account
Send registration request:
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"john.doe@example.com\",\"username\":\"johndoe\",\"password\":\"SecurePass123\",\"firstName\":\"John\",\"lastName\":\"Doe\"}"
```
**Console Check**: Look at your backend server console. You will see a mock email output with a verification link containing a token.
Copy the token value (e.g. `?token=abc...`).

### Step 2: Verify Email Address
Verify the account:
```bash
curl "http://localhost:5000/api/auth/verify-email?token=YOUR_VERIFICATION_TOKEN_FROM_CONSOLE"
```
You will get a JSON response: `Your email has been verified successfully. You can now log in.`

### Step 3: Login to Get Tokens
Authenticate credentials:
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"loginIdentifier\":\"johndoe\",\"password\":\"SecurePass123\"}"
```
This returns the JSON response containing your short-lived `accessToken` and long-lived `refreshToken`. If using a browser-like client, it also sets these tokens in HTTP-only cookies.

### Step 4: Fetch Protected Profile
Copy the `accessToken` and query the profile endpoint:
```bash
curl -H "Authorization: Bearer YOUR_ACCESS_TOKEN" http://localhost:5000/api/users/profile
```
You will see John Doe's profile data returned.

### Step 5: Test Role-Based Access (Admin Check)
John Doe has the default role `USER`. If you try to view all users:
```bash
curl -H "Authorization: Bearer YOUR_ACCESS_TOKEN" http://localhost:5000/api/users/admin
```
You will receive: `403 Forbidden` - `You do not have permission to perform this action.`

To test Admin access, you can update John Doe's role in the SQLite database to `ADMIN` (using a SQLite database viewer, or registering an Admin account if the database starts fresh).

### Step 6: Token Rotation (Refresh Session)
When the access token expires, request a new pair by presenting the refresh token:
```bash
curl -X POST http://localhost:5000/api/auth/refresh \
  -H "Content-Type: application/json" \
  -d "{\"refreshToken\":\"YOUR_REFRESH_TOKEN\"}"
```
The server invalidates your old refresh token, registers a new one, and returns a new Access/Refresh token pair.

### Step 7: Logout
End the session:
```bash
curl -X POST http://localhost:5000/api/auth/logout \
  -H "Content-Type: application/json" \
  -d "{\"refreshToken\":\"YOUR_CURRENT_REFRESH_TOKEN\"}"
```
Subsequent requests using that refresh token or accessing profiles will be blocked.
