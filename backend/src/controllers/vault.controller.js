/**
 * Vault Controller
 * Handles password vault operations
 */

import * as VaultService from '../services/vault.service.js';
import { asyncHandler, NotFoundError } from '../middleware/error.middleware.js';

/**
 * POST /vault
 * Create a new vault entry
 */
export const createEntry = asyncHandler(async (req, res) => {
    const entry = await VaultService.createEntry(
        req.user.id,
        req.validatedBody,
        req.auditContext
    );

    res.status(201).json({
        message: 'Entry created successfully',
        entry
    });
});

/**
 * GET /vault
 * List all vault entries (metadata only)
 */
export const getEntries = asyncHandler(async (req, res) => {
    const entries = await VaultService.getAllEntries(
        req.user.id,
        req.validatedQuery
    );

    res.json({ entries });
});

/**
 * GET /vault/:id
 * Get a single vault entry with encrypted data
 */
export const getEntry = asyncHandler(async (req, res) => {
    const entry = await VaultService.getEntry(
        req.user.id,
        req.validatedParams.id,
        req.auditContext
    );

    if (!entry) {
        throw new NotFoundError('Vault entry not found');
    }

    res.json({ entry });
});

/**
 * PUT /vault/:id
 * Update a vault entry
 */
export const updateEntry = asyncHandler(async (req, res) => {
    const entry = await VaultService.updateEntry(
        req.user.id,
        req.validatedParams.id,
        req.validatedBody,
        req.auditContext
    );

    if (!entry) {
        throw new NotFoundError('Vault entry not found');
    }

    res.json({
        message: 'Entry updated successfully',
        entry
    });
});

/**
 * DELETE /vault/:id
 * Delete a vault entry
 */
export const deleteEntry = asyncHandler(async (req, res) => {
    const success = await VaultService.deleteEntry(
        req.user.id,
        req.validatedParams.id,
        req.auditContext
    );

    if (!success) {
        throw new NotFoundError('Vault entry not found');
    }

    res.json({ message: 'Entry deleted successfully' });
});

/**
 * GET /vault/stats
 * Get vault statistics
 */
export const getStats = asyncHandler(async (req, res) => {
    const stats = await VaultService.getStats(req.user.id);
    res.json({ stats });
});

export default {
    createEntry,
    getEntries,
    getEntry,
    updateEntry,
    deleteEntry,
    getStats
};
