/**
 * Request Utilities
 * Helper functions for request handling
 */

/**
 * Extracts the real client IP address from request
 * Handles proxies and load balancers
 * 
 * SECURITY: Be careful trusting X-Forwarded-For in production
 * Configure your reverse proxy to set this correctly
 */
export function getClientIp(req) {
    // If behind a trusted reverse proxy
    if (process.env.TRUST_PROXY === 'true') {
        const forwardedFor = req.headers['x-forwarded-for'];
        if (forwardedFor) {
            // Take the first IP (original client)
            return forwardedFor.split(',')[0].trim();
        }

        // Alternative headers
        return req.headers['x-real-ip'] ||
            req.headers['x-client-ip'] ||
            req.connection?.remoteAddress ||
            req.socket?.remoteAddress ||
            'unknown';
    }

    // Direct connection
    return req.connection?.remoteAddress ||
        req.socket?.remoteAddress ||
        'unknown';
}

/**
 * Sanitizes user agent string
 */
export function sanitizeUserAgent(userAgent) {
    if (!userAgent) return null;
    // Limit length and remove potentially dangerous characters
    return userAgent.substring(0, 256).replace(/[<>]/g, '');
}

/**
 * Checks if request is from local network
 */
export function isLocalRequest(req) {
    const ip = getClientIp(req);
    return ip === '127.0.0.1' ||
        ip === '::1' ||
        ip.startsWith('192.168.') ||
        ip.startsWith('10.') ||
        ip.startsWith('172.');
}

export default {
    getClientIp,
    sanitizeUserAgent,
    isLocalRequest
};
