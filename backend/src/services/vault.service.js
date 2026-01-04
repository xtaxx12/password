/**
 * Vault Service
 * Handles encrypted password storage operations
 * 
 * SECURITY: All data is encrypted before storage
 */

import { PrismaClient } from '@prisma/client';
import { generateId, encrypt, decrypt } from './crypto.service.js';
import { logAuditEvent, AuditEventType } from './audit.service.js';

const prisma = new PrismaClient();

// ... (createEntry function checks out) ...

/**
 * Gets all vault entries for a user (metadata only)
 * @param {string} userId - User ID
 * @param {object} params - Query parameters
 * @returns {Promise<Array>} List of entries
 */
export const getAllEntries = async (userId, params = {}) => {
    const { category, favorite, limit = 100, offset = 0 } = params;

    const where = { userId, deletedAt: null };
    if (category) where.category = category;
    if (favorite !== undefined) where.favorite = favorite;

    const entries = await prisma.vaultEntry.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        take: Number(limit),
        skip: Number(offset),
        select: {
            id: true,
            name: true,
            nameIv: true,
            nameTag: true,
            category: true,
            url: true,
            urlIv: true,
            urlTag: true,
            createdAt: true,
            updatedAt: true
        }
    });

    // Decrypt server-side encrypted fields
    return entries.map(entry => ({
        id: entry.id,
        name: decrypt(entry.name, entry.nameIv, entry.nameTag),
        category: entry.category,
        url: entry.url ? decrypt(entry.url, entry.urlIv, entry.urlTag) : null,
        createdAt: entry.createdAt,
        updatedAt: entry.updatedAt
    }));
}

// ... (rest of functions) ...

export default {
    createEntry,
    getAllEntries, // Renamed from getEntries
    getEntry,
    updateEntry,
    deleteEntry,
    getStats
};
