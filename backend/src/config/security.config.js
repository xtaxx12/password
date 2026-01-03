/**
 * Security Configuration
 * Centralized security settings for the entire application
 * 
 * SECURITY NOTE: These values are carefully chosen based on OWASP recommendations
 * and current best practices. Modify with caution.
 */

export const securityConfig = {
  // Password Policy (OWASP recommendations)
  password: {
    minLength: 12,
    maxLength: 128,
    requireUppercase: true,
    requireLowercase: true,
    requireNumbers: true,
    requireSpecial: true,
    specialChars: '!@#$%^&*()_+-=[]{}|;:,.<>?',
    preventCommonPasswords: true,
    preventUserInfo: true
  },

  // Argon2id Configuration (OWASP recommendations)
  // Memory: 64 MB, Time: 3 iterations, Parallelism: 4
  argon2: {
    type: 2, // argon2id
    memoryCost: 65536, // 64 MB in KiB
    timeCost: 3,
    parallelism: 4,
    hashLength: 32,
    saltLength: 16
  },

  // JWT Configuration
  jwt: {
    accessTokenExpiry: process.env.JWT_ACCESS_EXPIRY || '15m',
    refreshTokenExpiry: process.env.JWT_REFRESH_EXPIRY || '7d',
    algorithm: 'HS256',
    issuer: 'securevault',
    audience: 'securevault-users'
  },

  // AES-256-GCM Encryption
  encryption: {
    algorithm: 'aes-256-gcm',
    ivLength: 16,
    tagLength: 16,
    keyLength: 32
  },

  // Rate Limiting
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
    max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'Too many requests',
      message: 'Please try again later',
      retryAfter: null
    }
  },

  // Login Rate Limiting (stricter)
  loginRateLimit: {
    windowMs: 15 * 60 * 1000,
    max: parseInt(process.env.LOGIN_RATE_LIMIT_MAX) || 5,
    skipSuccessfulRequests: true,
    message: {
      error: 'Too many login attempts',
      message: 'Account temporarily locked. Please try again in 15 minutes.'
    }
  },

  // Account Lockout
  accountLockout: {
    maxFailedAttempts: parseInt(process.env.MAX_FAILED_ATTEMPTS) || 5,
    lockoutDuration: parseInt(process.env.LOCKOUT_DURATION_MS) || 30 * 60 * 1000
  },

  // Session Configuration
  session: {
    absoluteTimeout: 24 * 60 * 60 * 1000, // 24 hours
    slidingTimeout: 2 * 60 * 60 * 1000, // 2 hours
    maxConcurrentSessions: 5
  },

  // Cookie Configuration
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/api/v1/auth',
    signed: true
  },

  // CORS Configuration
  cors: {
    origin: process.env.CORS_ORIGIN || 'https://localhost:3000',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID'],
    exposedHeaders: ['X-Request-ID', 'X-RateLimit-Remaining'],
    credentials: true,
    maxAge: 600
  },

  // Security Headers (Helmet configuration)
  headers: {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'https:'],
        connectSrc: ["'self'"],
        fontSrc: ["'self'"],
        objectSrc: ["'none'"],
        mediaSrc: ["'none'"],
        frameSrc: ["'none'"],
        upgradeInsecureRequests: []
      }
    },
    hsts: {
      maxAge: 31536000,
      includeSubDomains: true,
      preload: true
    }
  }
};

// Validate critical environment variables
export function validateSecurityConfig() {
  const requiredEnvVars = [
    'JWT_SECRET',
    'JWT_REFRESH_SECRET',
    'ENCRYPTION_KEY',
    'PEPPER',
    'COOKIE_SECRET'
  ];

  const missing = requiredEnvVars.filter(key => !process.env[key]);
  
  if (missing.length > 0) {
    throw new Error(
      `SECURITY ERROR: Missing required environment variables: ${missing.join(', ')}\n` +
      'Generate secrets using: openssl rand -base64 32'
    );
  }

  // Validate secret lengths
  if (process.env.JWT_SECRET.length < 32) {
    throw new Error('SECURITY ERROR: JWT_SECRET must be at least 32 characters');
  }

  if (process.env.ENCRYPTION_KEY.length < 32) {
    throw new Error('SECURITY ERROR: ENCRYPTION_KEY must be at least 32 characters');
  }

  // Warn about development mode
  if (process.env.NODE_ENV !== 'production') {
    console.warn('[SECURITY] Running in development mode - some security features may be relaxed');
  }

  return true;
}

export default securityConfig;
