/**
 * Authentication Middleware
 * Handles JWT verification and user context
 * 
 * SECURITY: All protected routes must use this middleware
 */

import { verifyAccessToken } from '../services/token.service.js';
import { logAuditEvent, AuditEventType } from '../services/audit.service.js';
import { getClientIp } from '../utils/request.js';

/**
 * Authenticates requests using JWT Bearer token
 */
export async function authenticate(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
            error: 'Unauthorized',
            message: 'No access token provided'
        });
    }

    const token = authHeader.substring(7);

    try {
        const payload = await verifyAccessToken(token);

        // Attach user info to request
        req.user = {
            id: payload.sub,
            email: payload.email
        };

        // Attach audit context
        req.auditContext = {
            ipAddress: getClientIp(req),
            userAgent: req.headers['user-agent']
        };

        next();
    } catch (error) {
        // Log failed authentication attempt
        await logAuditEvent({
            eventType: AuditEventType.INVALID_TOKEN,
            ipAddress: getClientIp(req),
            userAgent: req.headers['user-agent'],
            metadata: { error: error.message },
            success: false
        });

        if (error.message === 'Token has expired') {
            return res.status(401).json({
                error: 'TokenExpired',
                message: 'Access token has expired'
            });
        }

        return res.status(401).json({
            error: 'Unauthorized',
            message: 'Invalid access token'
        });
    }
}

/**
 * Optional authentication - doesn't fail if no token, but populates user if valid
 */
export async function optionalAuth(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return next();
    }

    const token = authHeader.substring(7);

    try {
        const payload = await verifyAccessToken(token);
        req.user = {
            id: payload.sub,
            email: payload.email
        };
    } catch (error) {
        // Ignore errors for optional auth
    }

    next();
}

export default { authenticate, optionalAuth };
