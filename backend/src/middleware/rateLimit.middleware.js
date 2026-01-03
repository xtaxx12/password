/**
 * Rate Limiting Middleware
 * Protects against brute force and DDoS attacks
 * 
 * SECURITY: Multiple layers of rate limiting
 */

import rateLimit from 'express-rate-limit';
import { securityConfig } from '../config/security.config.js';
import { getRedisClient } from '../utils/redis.js';
import { logAuditEvent, AuditEventType } from '../services/audit.service.js';
import { getClientIp } from '../utils/request.js';

const { rateLimit: rateLimitConfig, loginRateLimit } = securityConfig;

/**
 * Creates a rate limiter with Redis store (if available)
 */
function createLimiter(config) {
    return rateLimit({
        ...config,
        keyGenerator: (req) => {
            // Rate limit by IP + user ID if authenticated
            const ip = getClientIp(req);
            const userId = req.user?.id || 'anonymous';
            return `${ip}:${userId}`;
        },
        handler: async (req, res) => {
            // Log rate limit exceeded
            await logAuditEvent({
                userId: req.user?.id,
                eventType: AuditEventType.RATE_LIMIT_EXCEEDED,
                ipAddress: getClientIp(req),
                userAgent: req.headers['user-agent'],
                metadata: { path: req.path },
                success: false
            });

            res.status(429).json({
                error: 'TooManyRequests',
                message: config.message?.message || 'Too many requests, please try again later',
                retryAfter: Math.ceil(config.windowMs / 1000)
            });
        },
        skip: (req) => {
            // Skip rate limiting for health checks
            return req.path === '/health';
        }
    });
}

/**
 * Global rate limiter - applies to all requests
 */
export const globalLimiter = createLimiter({
    windowMs: rateLimitConfig.windowMs,
    max: rateLimitConfig.max,
    standardHeaders: rateLimitConfig.standardHeaders,
    legacyHeaders: rateLimitConfig.legacyHeaders,
    message: rateLimitConfig.message
});

/**
 * Auth rate limiter - stricter limits for login/register
 */
export const authLimiter = createLimiter({
    windowMs: loginRateLimit.windowMs,
    max: loginRateLimit.max,
    skipSuccessfulRequests: loginRateLimit.skipSuccessfulRequests,
    message: loginRateLimit.message
});

/**
 * Sensitive operations limiter - very strict
 */
export const sensitiveLimiter = createLimiter({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 10,
    message: {
        message: 'Too many sensitive operations. Please wait before trying again.'
    }
});

/**
 * Password reset limiter
 */
export const passwordResetLimiter = createLimiter({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 3,
    message: {
        message: 'Too many password reset attempts. Please wait before trying again.'
    }
});

export default {
    globalLimiter,
    authLimiter,
    sensitiveLimiter,
    passwordResetLimiter
};
