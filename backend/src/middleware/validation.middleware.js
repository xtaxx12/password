/**
 * Input Validation Middleware
 * Uses Zod for schema validation
 * 
 * SECURITY: Validates ALL user input before processing
 */

import { z } from 'zod';
import { securityConfig } from '../config/security.config.js';

const { password: passwordConfig } = securityConfig;

/**
 * Validates request body against a Zod schema
 */
export function validateBody(schema) {
    return (req, res, next) => {
        try {
            req.validatedBody = schema.parse(req.body);
            next();
        } catch (error) {
            if (error instanceof z.ZodError) {
                return res.status(400).json({
                    error: 'ValidationError',
                    message: 'Invalid request data',
                    details: error.errors.map(e => ({
                        field: e.path.join('.'),
                        message: e.message
                    }))
                });
            }
            next(error);
        }
    };
}

/**
 * Validates query parameters
 */
export function validateQuery(schema) {
    return (req, res, next) => {
        try {
            req.validatedQuery = schema.parse(req.query);
            next();
        } catch (error) {
            if (error instanceof z.ZodError) {
                return res.status(400).json({
                    error: 'ValidationError',
                    message: 'Invalid query parameters',
                    details: error.errors.map(e => ({
                        field: e.path.join('.'),
                        message: e.message
                    }))
                });
            }
            next(error);
        }
    };
}

/**
 * Validates URL parameters
 */
export function validateParams(schema) {
    return (req, res, next) => {
        try {
            req.validatedParams = schema.parse(req.params);
            next();
        } catch (error) {
            if (error instanceof z.ZodError) {
                return res.status(400).json({
                    error: 'ValidationError',
                    message: 'Invalid URL parameters',
                    details: error.errors.map(e => ({
                        field: e.path.join('.'),
                        message: e.message
                    }))
                });
            }
            next(error);
        }
    };
}

// ============================================
// Validation Schemas
// ============================================

// Password validation with security requirements
const passwordSchema = z.string()
    .min(passwordConfig.minLength, `Password must be at least ${passwordConfig.minLength} characters`)
    .max(passwordConfig.maxLength, `Password must not exceed ${passwordConfig.maxLength} characters`)
    .refine(
        (val) => !passwordConfig.requireUppercase || /[A-Z]/.test(val),
        'Password must contain at least one uppercase letter'
    )
    .refine(
        (val) => !passwordConfig.requireLowercase || /[a-z]/.test(val),
        'Password must contain at least one lowercase letter'
    )
    .refine(
        (val) => !passwordConfig.requireNumbers || /[0-9]/.test(val),
        'Password must contain at least one number'
    )
    .refine(
        (val) => !passwordConfig.requireSpecial || /[!@#$%^&*()_+\-=\[\]{}|;:,.<>?]/.test(val),
        'Password must contain at least one special character'
    );

// Email validation
const emailSchema = z.string()
    .email('Invalid email address')
    .max(255, 'Email too long')
    .toLowerCase()
    .trim();

// UUID validation
export const uuidSchema = z.string().uuid('Invalid ID format');

// Auth Schemas
export const registerSchema = z.object({
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string()
}).refine(
    (data) => data.password === data.confirmPassword,
    { message: 'Passwords do not match', path: ['confirmPassword'] }
);

export const loginSchema = z.object({
    email: emailSchema,
    password: z.string().min(1, 'Password is required')
});

export const changePasswordSchema = z.object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: passwordSchema,
    confirmPassword: z.string()
}).refine(
    (data) => data.newPassword === data.confirmPassword,
    { message: 'Passwords do not match', path: ['confirmPassword'] }
).refine(
    (data) => data.currentPassword !== data.newPassword,
    { message: 'New password must be different', path: ['newPassword'] }
);

// Vault Schemas
export const createVaultEntrySchema = z.object({
    name: z.string().min(1).max(255),
    encryptedData: z.string().min(1),
    iv: z.string().min(1),
    tag: z.string().min(1),
    category: z.string().max(50).optional().default('general'),
    url: z.string().url().max(2048).optional().nullable(),
    notes: z.string().max(10000).optional().nullable()
});

export const updateVaultEntrySchema = z.object({
    name: z.string().min(1).max(255).optional(),
    encryptedData: z.string().min(1).optional(),
    iv: z.string().min(1).optional(),
    tag: z.string().min(1).optional(),
    category: z.string().max(50).optional(),
    url: z.string().url().max(2048).optional().nullable(),
    notes: z.string().max(10000).optional().nullable()
}).refine(
    (data) => Object.keys(data).length > 0,
    { message: 'At least one field must be provided' }
);

export const vaultQuerySchema = z.object({
    category: z.string().optional(),
    search: z.string().optional(),
    limit: z.string().transform(Number).pipe(z.number().int().positive().max(100)).optional(),
    offset: z.string().transform(Number).pipe(z.number().int().nonnegative()).optional()
});

export const idParamSchema = z.object({
    id: uuidSchema
});

export default {
    validateBody,
    validateQuery,
    validateParams,
    registerSchema,
    loginSchema,
    changePasswordSchema,
    createVaultEntrySchema,
    updateVaultEntrySchema,
    vaultQuerySchema,
    idParamSchema
};
