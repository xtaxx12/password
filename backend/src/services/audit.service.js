/**
 * Audit Service
 * Handles security event logging and audit trail
 * 
 * SECURITY: All sensitive operations are logged (no PII in logs)
 */

import { PrismaClient } from '@prisma/client';
import { hash } from './crypto.service.js';

const prisma = new PrismaClient();

// Audit event types
export const AuditEventType = {
    // Authentication events
    LOGIN_SUCCESS: 'LOGIN_SUCCESS',
    LOGIN_FAILED: 'LOGIN_FAILED',
    LOGOUT: 'LOGOUT',
    TOKEN_REFRESH: 'TOKEN_REFRESH',
    PASSWORD_CHANGE: 'PASSWORD_CHANGE',
    PASSWORD_RESET_REQUEST: 'PASSWORD_RESET_REQUEST',
    PASSWORD_RESET_COMPLETE: 'PASSWORD_RESET_COMPLETE',
    ACCOUNT_LOCKED: 'ACCOUNT_LOCKED',
    ACCOUNT_UNLOCKED: 'ACCOUNT_UNLOCKED',

    // Vault events
    VAULT_ENTRY_CREATE: 'VAULT_ENTRY_CREATE',
    VAULT_ENTRY_READ: 'VAULT_ENTRY_READ',
    VAULT_ENTRY_UPDATE: 'VAULT_ENTRY_UPDATE',
    VAULT_ENTRY_DELETE: 'VAULT_ENTRY_DELETE',

    // Security events
    RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
    INVALID_TOKEN: 'INVALID_TOKEN',
    TOKEN_REUSE_DETECTED: 'TOKEN_REUSE_DETECTED',
    SUSPICIOUS_ACTIVITY: 'SUSPICIOUS_ACTIVITY',

    // User events
    USER_REGISTER: 'USER_REGISTER',
    USER_DELETE: 'USER_DELETE',
    SETTINGS_CHANGE: 'SETTINGS_CHANGE'
};

/**
 * Logs an audit event
 * @param {object} event - Audit event details
 */
export async function logAuditEvent({
    userId,
    eventType,
    resourceType = null,
    resourceId = null,
    ipAddress,
    userAgent,
    metadata = {},
    success = true
}) {
    try {
        // Sanitize metadata to prevent PII leakage
        const sanitizedMetadata = sanitizeMetadata(metadata);

        // Hash IP for privacy (can still compare for analysis)
        const ipHash = ipAddress ? hash(ipAddress) : null;

        await prisma.auditLog.create({
            data: {
                userId,
                eventType,
                resourceType,
                resourceId,
                ipHash,
                userAgent: truncateUserAgent(userAgent),
                metadata: sanitizedMetadata,
                success,
                timestamp: new Date()
            }
        });
    } catch (error) {
        // Log audit failures to console but don't fail the operation
        console.error('[AUDIT] Failed to log event:', error.message);
        // In production, send to backup logging system
    }
}

/**
 * Retrieves audit logs for a user
 * @param {string} userId - User ID
 * @param {object} options - Query options
 * @returns {Promise<Array>} Audit logs
 */
export async function getUserAuditLogs(userId, options = {}) {
    const {
        limit = 50,
        offset = 0,
        eventTypes = null,
        startDate = null,
        endDate = null
    } = options;

    const where = { userId };

    if (eventTypes && eventTypes.length > 0) {
        where.eventType = { in: eventTypes };
    }

    if (startDate || endDate) {
        where.timestamp = {};
        if (startDate) where.timestamp.gte = new Date(startDate);
        if (endDate) where.timestamp.lte = new Date(endDate);
    }

    return prisma.auditLog.findMany({
        where,
        orderBy: { timestamp: 'desc' },
        take: limit,
        skip: offset,
        select: {
            id: true,
            eventType: true,
            resourceType: true,
            success: true,
            timestamp: true,
            metadata: true
        }
    });
}

/**
 * Gets security summary for a user
 * @param {string} userId - User ID
 * @returns {Promise<object>} Security summary
 */
export async function getSecuritySummary(userId) {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [
        failedLogins,
        successfulLogins,
        passwordChanges,
        suspiciousActivities
    ] = await Promise.all([
        prisma.auditLog.count({
            where: {
                userId,
                eventType: AuditEventType.LOGIN_FAILED,
                timestamp: { gte: thirtyDaysAgo }
            }
        }),
        prisma.auditLog.count({
            where: {
                userId,
                eventType: AuditEventType.LOGIN_SUCCESS,
                timestamp: { gte: thirtyDaysAgo }
            }
        }),
        prisma.auditLog.count({
            where: {
                userId,
                eventType: AuditEventType.PASSWORD_CHANGE,
                timestamp: { gte: thirtyDaysAgo }
            }
        }),
        prisma.auditLog.count({
            where: {
                userId,
                eventType: AuditEventType.SUSPICIOUS_ACTIVITY,
                timestamp: { gte: thirtyDaysAgo }
            }
        })
    ]);

    return {
        period: '30 days',
        failedLogins,
        successfulLogins,
        passwordChanges,
        suspiciousActivities,
        lastLogin: await getLastLoginTime(userId)
    };
}

/**
 * Gets the last login time for a user
 */
async function getLastLoginTime(userId) {
    const lastLogin = await prisma.auditLog.findFirst({
        where: {
            userId,
            eventType: AuditEventType.LOGIN_SUCCESS
        },
        orderBy: { timestamp: 'desc' },
        select: { timestamp: true }
    });

    return lastLogin?.timestamp || null;
}

/**
 * Removes sensitive data from metadata
 */
function sanitizeMetadata(metadata) {
    if (!metadata || typeof metadata !== 'object') {
        return {};
    }

    const sensitiveFields = [
        'password', 'token', 'secret', 'key',
        'creditCard', 'ssn', 'email', 'phone'
    ];

    const sanitized = { ...metadata };

    for (const field of sensitiveFields) {
        if (field in sanitized) {
            sanitized[field] = '[REDACTED]';
        }
    }

    return sanitized;
}

/**
 * Truncates user agent to reasonable length
 */
function truncateUserAgent(userAgent) {
    if (!userAgent) return null;
    return userAgent.substring(0, 256);
}

export default {
    AuditEventType,
    logAuditEvent,
    getUserAuditLogs,
    getSecuritySummary
};
