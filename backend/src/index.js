/**
 * SecureVault API - Main Entry Point
 * 
 * A secure-by-design password manager API
 * Implements OWASP Top 10 protections
 */

import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import hpp from 'hpp';

// Security
import { securityHeaders, customSecurityHeaders } from './middleware/security.middleware.js';
import { globalLimiter } from './middleware/rateLimit.middleware.js';
import { errorHandler, notFoundHandler } from './middleware/error.middleware.js';
import { validateSecurityConfig, securityConfig } from './config/security.config.js';

// Utilities
import { logger, requestLogger } from './utils/logger.js';
import { initRedis } from './utils/redis.js';

// Routes
import authRoutes from './routes/auth.routes.js';
import vaultRoutes from './routes/vault.routes.js';

// Validate security configuration on startup
try {
    validateSecurityConfig();
} catch (error) {
    console.error(error.message);
    process.exit(1);
}

const app = express();
const PORT = process.env.PORT || 4000;
const API_VERSION = process.env.API_VERSION || 'v1';

// =============================================================================
// Security Middleware (applied first)
// =============================================================================

// Security headers (Helmet + custom)
app.use(securityHeaders);
app.use(customSecurityHeaders);

// Prevent HTTP Parameter Pollution
app.use(hpp());

// CORS configuration
app.use(cors(securityConfig.cors));

// Rate limiting
app.use(globalLimiter);

// =============================================================================
// Request Parsing
// =============================================================================

// JSON body parser with size limit
app.use(express.json({
    limit: '10kb',
    strict: true
}));

// URL-encoded body parser
app.use(express.urlencoded({
    extended: true,
    limit: '10kb'
}));

// Cookie parser with secret for signed cookies
app.use(cookieParser(process.env.COOKIE_SECRET));

// Compression
app.use(compression());

// Request logging
app.use(requestLogger);

// =============================================================================
// Trust Proxy (for rate limiting behind reverse proxy)
// =============================================================================

if (process.env.TRUST_PROXY === 'true') {
    app.set('trust proxy', true); // Trust all hops, needed for Docker network
}

// =============================================================================
// API Routes
// =============================================================================

const apiBase = `/api/${API_VERSION}`;

// Health check (not rate limited)
app.get('/health', (req, res) => {
    res.json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        version: process.env.npm_package_version || '1.0.0'
    });
});

// Auth routes
app.use(`${apiBase}/auth`, authRoutes);

// Vault routes
app.use(`${apiBase}/vault`, vaultRoutes);

// =============================================================================
// Error Handling
// =============================================================================

// 404 handler
app.use(notFoundHandler);

// Global error handler
app.use(errorHandler);

// =============================================================================
// Server Startup
// =============================================================================

async function startServer() {
    try {
        // Initialize Redis (optional, graceful fallback)
        await initRedis();

        app.listen(PORT, () => {
            logger.info(`🔐 SecureVault API started`, {
                port: PORT,
                environment: process.env.NODE_ENV,
                apiVersion: API_VERSION
            });

            if (process.env.NODE_ENV === 'development') {
                console.log(`\n🚀 Server running at http://localhost:${PORT}`); // eslint-disable-line no-console
                console.log(`📚 API Base: http://localhost:${PORT}${apiBase}`); // eslint-disable-line no-console
                console.log(`❤️  Health: http://localhost:${PORT}/health\n`); // eslint-disable-line no-console
            }
        });
    } catch (error) {
        logger.error('Failed to start server', { error: error.message });
        process.exit(1);
    }
}

// Graceful shutdown
process.on('SIGTERM', () => {
    logger.info('SIGTERM received, shutting down gracefully');
    process.exit(0);
});

process.on('SIGINT', () => {
    logger.info('SIGINT received, shutting down gracefully');
    process.exit(0);
});

// Unhandled rejections
process.on('unhandledRejection', (reason, promise) => {
    logger.error('Unhandled Rejection', { reason, promise });
});

// Start the server
startServer();

export default app;
