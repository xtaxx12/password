/**
 * Auth Routes
 * Authentication endpoints
 */

import { Router } from 'express';
import * as AuthController from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authLimiter, passwordResetLimiter } from '../middleware/rateLimit.middleware.js';
import { validateBody, registerSchema, loginSchema } from '../middleware/validation.middleware.js';

const router = Router();

/**
 * @route   POST /auth/register
 * @desc    Register a new user
 * @access  Public (rate limited)
 */
router.post(
    '/register',
    authLimiter,
    validateBody(registerSchema),
    AuthController.register
);

/**
 * @route   POST /auth/login
 * @desc    Login and get tokens
 * @access  Public (rate limited)
 */
router.post(
    '/login',
    authLimiter,
    validateBody(loginSchema),
    AuthController.login
);

/**
 * @route   POST /auth/logout
 * @desc    Logout and revoke tokens
 * @access  Private
 */
router.post(
    '/logout',
    authenticate,
    AuthController.logout
);

/**
 * @route   POST /auth/refresh
 * @desc    Refresh access token
 * @access  Public (requires refresh token cookie)
 */
router.post(
    '/refresh',
    AuthController.refresh
);

/**
 * @route   GET /auth/me
 * @desc    Get current user info
 * @access  Private
 */
router.get(
    '/me',
    authenticate,
    AuthController.getMe
);

export default router;
