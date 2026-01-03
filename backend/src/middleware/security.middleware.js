/**
 * Security Headers Middleware
 * Applies security headers using Helmet + custom headers
 * 
 * SECURITY: Defense against XSS, clickjacking, MIME sniffing, etc.
 */

import helmet from 'helmet';
import { securityConfig } from '../config/security.config.js';

const { headers } = securityConfig;

/**
 * Configure Helmet with strict security headers
 */
export const securityHeaders = helmet({
    contentSecurityPolicy: headers.contentSecurityPolicy,
    crossOriginEmbedderPolicy: true,
    crossOriginOpenerPolicy: { policy: 'same-origin' },
    crossOriginResourcePolicy: { policy: 'same-origin' },
    dnsPrefetchControl: { allow: false },
    frameguard: { action: 'deny' },
    hidePoweredBy: true,
    hsts: headers.hsts,
    ieNoOpen: true,
    noSniff: true,
    originAgentCluster: true,
    permittedCrossDomainPolicies: { permittedPolicies: 'none' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    xssFilter: true
});

/**
 * Custom security headers not covered by Helmet
 */
export function customSecurityHeaders(req, res, next) {
    // Prevent caching of sensitive data
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.setHeader('Surrogate-Control', 'no-store');

    // Additional permissions policy
    res.setHeader('Permissions-Policy',
        'camera=(), microphone=(), geolocation=(), payment=(), usb=(), magnetometer=(), gyroscope=(), accelerometer=()'
    );

    // Request ID for tracing (generated if not present)
    const requestId = req.headers['x-request-id'] || generateRequestId();
    req.requestId = requestId;
    res.setHeader('X-Request-ID', requestId);

    next();
}

/**
 * Generates a unique request ID
 */
function generateRequestId() {
    return `req_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
}

export default {
    securityHeaders,
    customSecurityHeaders
};
