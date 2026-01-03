/**
 * Vault Routes
 * Password vault CRUD endpoints
 */

import { Router } from 'express';
import * as VaultController from '../controllers/vault.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import {
    validateBody,
    validateQuery,
    validateParams,
    createVaultEntrySchema,
    updateVaultEntrySchema,
    vaultQuerySchema,
    idParamSchema
} from '../middleware/validation.middleware.js';

const router = Router();

// All vault routes require authentication
router.use(authenticate);

/**
 * @route   GET /vault
 * @desc    List all vault entries
 * @access  Private
 */
router.get(
    '/',
    validateQuery(vaultQuerySchema),
    VaultController.getEntries
);

/**
 * @route   GET /vault/stats
 * @desc    Get vault statistics
 * @access  Private
 */
router.get(
    '/stats',
    VaultController.getStats
);

/**
 * @route   POST /vault
 * @desc    Create a new vault entry
 * @access  Private
 */
router.post(
    '/',
    validateBody(createVaultEntrySchema),
    VaultController.createEntry
);

/**
 * @route   GET /vault/:id
 * @desc    Get a single vault entry
 * @access  Private
 */
router.get(
    '/:id',
    validateParams(idParamSchema),
    VaultController.getEntry
);

/**
 * @route   PUT /vault/:id
 * @desc    Update a vault entry
 * @access  Private
 */
router.put(
    '/:id',
    validateParams(idParamSchema),
    validateBody(updateVaultEntrySchema),
    VaultController.updateEntry
);

/**
 * @route   DELETE /vault/:id
 * @desc    Delete a vault entry
 * @access  Private
 */
router.delete(
    '/:id',
    validateParams(idParamSchema),
    VaultController.deleteEntry
);

export default router;
