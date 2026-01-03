/**
 * Auth Controller
 * Handles authentication endpoints
 */

import { PrismaClient } from '@prisma/client';
import { hashPassword, verifyPassword, needsRehash } from '../services/password.service.js';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken, blacklistToken } from '../services/token.service.js';
import { logAuditEvent, AuditEventType } from '../services/audit.service.js';
import { asyncHandler, ConflictError, UnauthorizedError } from '../middleware/error.middleware.js';
import { getClientIp } from '../utils/request.js';
import { securityConfig } from '../config/security.config.js';

const prisma = new PrismaClient();

/**
 * POST /auth/register
 * Register a new user
 */
export const register = asyncHandler(async (req, res) => {
    const { email, password } = req.validatedBody;

    // Check if user exists
    const existing = await prisma.user.findUnique({
        where: { email }
    });

    if (existing) {
        throw new ConflictError('Email already registered');
    }

    // Hash password with Argon2id
    const passwordHash = await hashPassword(password);

    // Create user
    const user = await prisma.user.create({
        data: {
            email,
            passwordHash,
            createdAt: new Date(),
            lastLoginAt: null
        }
    });

    // Audit log
    await logAuditEvent({
        userId: user.id,
        eventType: AuditEventType.USER_REGISTER,
        ipAddress: getClientIp(req),
        userAgent: req.headers['user-agent']
    });

    res.status(201).json({
        message: 'User registered successfully',
        userId: user.id
    });
});

/**
 * POST /auth/login
 * Authenticate user and return tokens
 */
export const login = asyncHandler(async (req, res) => {
    const { email, password } = req.validatedBody;
    const ipAddress = getClientIp(req);
    const userAgent = req.headers['user-agent'];

    // Find user
    const user = await prisma.user.findUnique({
        where: { email }
    });

    if (!user) {
        // Constant-time response to prevent user enumeration
        await hashPassword('dummy-password-for-timing');

        await logAuditEvent({
            eventType: AuditEventType.LOGIN_FAILED,
            ipAddress,
            userAgent,
            metadata: { reason: 'User not found' },
            success: false
        });

        throw new UnauthorizedError('Invalid email or password');
    }

    // Check account lockout
    if (user.lockedUntil && new Date(user.lockedUntil) > new Date()) {
        await logAuditEvent({
            userId: user.id,
            eventType: AuditEventType.LOGIN_FAILED,
            ipAddress,
            userAgent,
            metadata: { reason: 'Account locked' },
            success: false
        });

        const remainingTime = Math.ceil((user.lockedUntil - new Date()) / 60000);
        throw new UnauthorizedError(`Account locked. Try again in ${remainingTime} minutes.`);
    }

    // Verify password
    const isValid = await verifyPassword(password, user.passwordHash);

    if (!isValid) {
        // Increment failed attempts
        const failedAttempts = (user.failedLoginAttempts || 0) + 1;
        const updateData = { failedLoginAttempts: failedAttempts };

        // Lock account if too many failures
        if (failedAttempts >= securityConfig.accountLockout.maxFailedAttempts) {
            updateData.lockedUntil = new Date(Date.now() + securityConfig.accountLockout.lockoutDuration);

            await logAuditEvent({
                userId: user.id,
                eventType: AuditEventType.ACCOUNT_LOCKED,
                ipAddress,
                userAgent,
                metadata: { failedAttempts }
            });
        }

        await prisma.user.update({
            where: { id: user.id },
            data: updateData
        });

        await logAuditEvent({
            userId: user.id,
            eventType: AuditEventType.LOGIN_FAILED,
            ipAddress,
            userAgent,
            metadata: { failedAttempts },
            success: false
        });

        throw new UnauthorizedError('Invalid email or password');
    }

    // Check if password needs rehashing (algorithm upgrade)
    if (await needsRehash(user.passwordHash)) {
        const newHash = await hashPassword(password);
        await prisma.user.update({
            where: { id: user.id },
            data: { passwordHash: newHash }
        });
    }

    // Generate tokens
    const accessToken = await generateAccessToken(user);
    const { token: refreshToken, familyId } = await generateRefreshToken(user);

    // Reset failed attempts and update last login
    await prisma.user.update({
        where: { id: user.id },
        data: {
            failedLoginAttempts: 0,
            lockedUntil: null,
            lastLoginAt: new Date(),
            tokenFamily: familyId
        }
    });

    // Audit log
    await logAuditEvent({
        userId: user.id,
        eventType: AuditEventType.LOGIN_SUCCESS,
        ipAddress,
        userAgent
    });

    // Set refresh token in HttpOnly cookie
    res.cookie('refreshToken', refreshToken, {
        ...securityConfig.cookie,
        maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });

    res.json({
        accessToken,
        user: {
            id: user.id,
            email: user.email
        }
    });
});

/**
 * POST /auth/logout
 * Revoke tokens and end session
 */
export const logout = asyncHandler(async (req, res) => {
    const refreshToken = req.cookies.refreshToken;

    if (refreshToken) {
        try {
            const payload = await verifyRefreshToken(refreshToken);
            // Blacklist the token
            await blacklistToken(payload.jti, 7 * 24 * 60 * 60); // 7 days
        } catch (error) {
            // Token already invalid, proceed with logout
        }
    }

    // Audit log
    await logAuditEvent({
        userId: req.user.id,
        eventType: AuditEventType.LOGOUT,
        ipAddress: getClientIp(req),
        userAgent: req.headers['user-agent']
    });

    // Clear cookie
    res.clearCookie('refreshToken', {
        path: securityConfig.cookie.path
    });

    res.json({ message: 'Logged out successfully' });
});

/**
 * POST /auth/refresh
 * Refresh access token using refresh token
 */
export const refresh = asyncHandler(async (req, res) => {
    const refreshToken = req.cookies.refreshToken;

    if (!refreshToken) {
        throw new UnauthorizedError('No refresh token provided');
    }

    const payload = await verifyRefreshToken(refreshToken);

    // Get user
    const user = await prisma.user.findUnique({
        where: { id: payload.sub }
    });

    if (!user) {
        throw new UnauthorizedError('User not found');
    }

    // Generate new tokens (rotation)
    const accessToken = await generateAccessToken(user);
    const { token: newRefreshToken, familyId } = await generateRefreshToken(user, payload.family);

    // Blacklist old refresh token
    await blacklistToken(payload.jti, 7 * 24 * 60 * 60);

    // Update user's token family
    await prisma.user.update({
        where: { id: user.id },
        data: { tokenFamily: familyId }
    });

    // Audit log
    await logAuditEvent({
        userId: user.id,
        eventType: AuditEventType.TOKEN_REFRESH,
        ipAddress: getClientIp(req),
        userAgent: req.headers['user-agent']
    });

    // Set new refresh token
    res.cookie('refreshToken', newRefreshToken, {
        ...securityConfig.cookie,
        maxAge: 7 * 24 * 60 * 60 * 1000
    });

    res.json({ accessToken });
});

/**
 * GET /auth/me
 * Get current user info
 */
export const getMe = asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({
        where: { id: req.user.id },
        select: {
            id: true,
            email: true,
            createdAt: true,
            lastLoginAt: true
        }
    });

    if (!user) {
        throw new UnauthorizedError('User not found');
    }

    res.json({ user });
});

export default {
    register,
    login,
    logout,
    refresh,
    getMe
};
