/**
 * Error Handling Middleware
 * Centralized error handling with security considerations
 * 
 * SECURITY: Never expose internal errors to clients
 */

import { logger } from '../utils/logger.js';

/**
 * Custom application error class
 */
export class AppError extends Error {
    constructor(message, statusCode, code = 'INTERNAL_ERROR') {
        super(message);
        this.statusCode = statusCode;
        this.code = code;
        this.isOperational = true;

        Error.captureStackTrace(this, this.constructor);
    }
}

// Pre-defined error types
export class NotFoundError extends AppError {
    constructor(message = 'Resource not found') {
        super(message, 404, 'NOT_FOUND');
    }
}

export class UnauthorizedError extends AppError {
    constructor(message = 'Unauthorized access') {
        super(message, 401, 'UNAUTHORIZED');
    }
}

export class ForbiddenError extends AppError {
    constructor(message = 'Access forbidden') {
        super(message, 403, 'FORBIDDEN');
    }
}

export class ValidationError extends AppError {
    constructor(message = 'Validation failed', details = []) {
        super(message, 400, 'VALIDATION_ERROR');
        this.details = details;
    }
}

export class ConflictError extends AppError {
    constructor(message = 'Resource conflict') {
        super(message, 409, 'CONFLICT');
    }
}

/**
 * Global error handler middleware
 */
export const errorHandler = (err, req, res, _next) => {
    // Default to 500 internal server error
    err.statusCode = err.statusCode || 500;
    err.code = err.code || 'INTERNAL_ERROR';

    // Log the error
    if (err.statusCode >= 500) {
        logger.error('Server error', {
            error: err.message,
            stack: err.stack,
            path: req.path,
            method: req.method,
            requestId: req.requestId,
            userId: req.user?.id
        });
    } else {
        logger.warn('Client error', {
            error: err.message,
            code: err.code,
            path: req.path,
            method: req.method,
            requestId: req.requestId
        });
    }

    // Build response
    const response = {
        error: err.code,
        message: err.isOperational ? err.message : 'An unexpected error occurred',
        requestId: req.requestId
    };

    // Include validation details if present
    if (err.details) {
        response.details = err.details;
    }

    // In development, include stack trace
    if (process.env.NODE_ENV === 'development' && err.stack) {
        response.stack = err.stack;
    }

    res.status(err.statusCode).json(response);
}

/**
 * Handle 404 Not Found for unknown routes
 */
export function notFoundHandler(req, res) {
    res.status(404).json({
        error: 'NOT_FOUND',
        message: `Route ${req.method} ${req.path} not found`,
        requestId: req.requestId
    });
}

/**
 * Async handler wrapper - catches async errors
 */
export function asyncHandler(fn) {
    return (req, res, next) => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
}

export default {
    AppError,
    NotFoundError,
    UnauthorizedError,
    ForbiddenError,
    ValidationError,
    ConflictError,
    errorHandler,
    notFoundHandler,
    asyncHandler
};
