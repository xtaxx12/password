/**
 * Logger Utility
 * Structured logging with security considerations
 * 
 * SECURITY: Never log sensitive data (passwords, tokens, etc.)
 */

import winston from 'winston';

const { combine, timestamp, errors, json, colorize, printf } = winston.format;

// Custom format for development
const devFormat = printf(({ level, message, timestamp, ...meta }) => {
    let msg = `${timestamp} [${level}]: ${message}`;
    if (Object.keys(meta).length > 0) {
        msg += ` ${JSON.stringify(meta)}`;
    }
    return msg;
});

// Create logger instance
export const logger = winston.createLogger({
    level: process.env.LOG_LEVEL || 'info',
    format: combine(
        timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        errors({ stack: true })
    ),
    defaultMeta: {
        service: 'securevault-api',
        version: process.env.npm_package_version || '1.0.0'
    },
    transports: []
});

// Console transport (always on)
if (process.env.NODE_ENV === 'development') {
    logger.add(new winston.transports.Console({
        format: combine(
            colorize(),
            devFormat
        )
    }));
} else {
    // Production: JSON format
    logger.add(new winston.transports.Console({
        format: json()
    }));
}

// File transport (production)
if (process.env.NODE_ENV === 'production') {
    // Error logs
    logger.add(new winston.transports.File({
        filename: 'logs/error.log',
        level: 'error',
        format: json(),
        maxsize: 10485760, // 10MB
        maxFiles: 5
    }));

    // Combined logs
    logger.add(new winston.transports.File({
        filename: 'logs/combined.log',
        format: json(),
        maxsize: 10485760,
        maxFiles: 5
    }));
}

/**
 * Request logging middleware
 */
export function requestLogger(req, res, next) {
    const start = Date.now();

    res.on('finish', () => {
        const duration = Date.now() - start;

        // Don't log health checks
        if (req.path === '/health') return;

        const logData = {
            method: req.method,
            path: req.path,
            statusCode: res.statusCode,
            duration: `${duration}ms`,
            requestId: req.requestId,
            userId: req.user?.id
        };

        if (res.statusCode >= 500) {
            logger.error('Request failed', logData);
        } else if (res.statusCode >= 400) {
            logger.warn('Client error', logData);
        } else {
            logger.info('Request completed', logData);
        }
    });

    next();
}

/**
 * Security event logger
 */
export function logSecurityEvent(event, details = {}) {
    logger.warn(`[SECURITY] ${event}`, {
        type: 'security_event',
        event,
        ...details,
        timestamp: new Date().toISOString()
    });
}

export default { logger, requestLogger, logSecurityEvent };
