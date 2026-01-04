/**
 * Vault Service
 * Handles encrypted password storage operations
 * 
 * SECURITY: All data is encrypted before storage
 */

import { PrismaClient } from '@prisma/client';
import { generateId } from './crypto.service.js';
import { logAuditEvent, AuditEventType } from './audit.service.js';

const prisma = new PrismaClient();

/**
 * Creates a new vault entry
 * @param {string} userId - Owner user ID
 * @param {object} entryData - Entry data (already client-encrypted)
 * @param {object} auditContext - Context for audit logging
 * @returns {Promise<object>} Created entry
 */
export async function createEntry(userId, entryData, auditContext = {}) {
    const { name, encryptedData, iv, tag, category, url, notes } = entryData;

    // Server-side encryption of metadata
    const encryptedName = encrypt(name);
    const encryptedUrl = url ? encrypt(url) : null;
    const encryptedNotes = notes ? encrypt(notes) : null;

    const entry = await prisma.vaultEntry.create({
        data: {
            userId,
            name: encryptedName.ciphertext,
            nameIv: encryptedName.iv,
            nameTag: encryptedName.tag,
            encryptedData,
            iv,
            tag,
            category: category || 'general',
            url: encryptedUrl?.ciphertext || null,
            urlIv: encryptedUrl?.iv || null,
            urlTag: encryptedUrl?.tag || null,
            notes: encryptedNotes?.ciphertext || null,
            notesIv: encryptedNotes?.iv || null,
            notesTag: encryptedNotes?.tag || null
        }
    });

    // Audit log
    await logAuditEvent({
        userId,
        eventType: AuditEventType.VAULT_ENTRY_CREATE,
        resourceType: 'VaultEntry',
        resourceId: entry.id,
        ...auditContext
    });

    return {
        id: entry.id,
        category: entry.category,
        createdAt: entry.createdAt,
        updatedAt: entry.updatedAt
    };
}

/**
 * Gets all vault entries for a user (metadata only)
 * @param {string} userId - User ID
 * @param {object} params - Query parameters
 * @param {string} [params.category] - Filter by category
 * @param {boolean} [params.favorite] - Filter by favorite status
 * @param {string} [params.sort='updatedAt'] - Field to sort by
 * @param {string} [params.order='desc'] - Sort order ('asc' or 'desc')
 * @returns {Promise<Array>} List of entries
 */
export const getAllEntries = async (userId, params = {}) => {
    const { category, favorite, sort = 'updatedAt', order = 'desc' } = params;

    const where = { userId, deletedAt: null };
    if (category) where.category = category;
    if (favorite !== undefined) where.favorite = favorite;

    const entries = await prisma.vaultEntry.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        take: limit,
        skip: offset,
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

/**
 * Gets a single vault entry with full encrypted data
 * @param {string} userId - User ID
 * @param {string} entryId - Entry ID
 * @param {object} auditContext - Audit context
 * @returns {Promise<object>} Entry with encrypted data
 */
export async function getEntry(userId, entryId, auditContext = {}) {
    const entry = await prisma.vaultEntry.findFirst({
        where: {
            id: entryId,
            userId,
            deletedAt: null
        }
    });

    if (!entry) {
        return null;
    }

    // Audit log
    await logAuditEvent({
        userId,
        eventType: AuditEventType.VAULT_ENTRY_READ,
        resourceType: 'VaultEntry',
        resourceId: entryId,
        ...auditContext
    });

    return {
        id: entry.id,
        name: decrypt(entry.name, entry.nameIv, entry.nameTag),
        encryptedData: entry.encryptedData,
        iv: entry.iv,
        tag: entry.tag,
        category: entry.category,
        url: entry.url ? decrypt(entry.url, entry.urlIv, entry.urlTag) : null,
        notes: entry.notes ? decrypt(entry.notes, entry.notesIv, entry.notesTag) : null,
        createdAt: entry.createdAt,
        updatedAt: entry.updatedAt
    };
}

/**
 * Updates a vault entry
 * @param {string} userId - User ID
 * @param {string} entryId - Entry ID
 * @param {object} updateData - Updated data
 * @param {object} auditContext - Audit context
 * @returns {Promise<object>} Updated entry
 */
export async function updateEntry(userId, entryId, updateData, auditContext = {}) {
    // Verify ownership
    const existing = await prisma.vaultEntry.findFirst({
        where: { id: entryId, userId, deletedAt: null }
    });

    if (!existing) {
        return null;
    }

    const data = {};

    // Re-encrypt updated fields
    if (updateData.name) {
        const encryptedName = encrypt(updateData.name);
        data.name = encryptedName.ciphertext;
        data.nameIv = encryptedName.iv;
        data.nameTag = encryptedName.tag;
    }

    if (updateData.encryptedData) {
        data.encryptedData = updateData.encryptedData;
        data.iv = updateData.iv;
        data.tag = updateData.tag;
    }

    if (updateData.url !== undefined) {
        if (updateData.url) {
            const encryptedUrl = encrypt(updateData.url);
            data.url = encryptedUrl.ciphertext;
            data.urlIv = encryptedUrl.iv;
            data.urlTag = encryptedUrl.tag;
        } else {
            data.url = null;
            data.urlIv = null;
            data.urlTag = null;
        }
    }

    if (updateData.notes !== undefined) {
        if (updateData.notes) {
            const encryptedNotes = encrypt(updateData.notes);
            data.notes = encryptedNotes.ciphertext;
            data.notesIv = encryptedNotes.iv;
            data.notesTag = encryptedNotes.tag;
        } else {
            data.notes = null;
            data.notesIv = null;
            data.notesTag = null;
        }
    }

    if (updateData.category) {
        data.category = updateData.category;
    }

    const updated = await prisma.vaultEntry.update({
        where: { id: entryId },
        data
    });

    // Audit log
    await logAuditEvent({
        userId,
        eventType: AuditEventType.VAULT_ENTRY_UPDATE,
        resourceType: 'VaultEntry',
        resourceId: entryId,
        metadata: { fieldsUpdated: Object.keys(updateData) },
        ...auditContext
    });

    return {
        id: updated.id,
        category: updated.category,
        updatedAt: updated.updatedAt
    };
}

/**
 * Soft deletes a vault entry
 * @param {string} userId - User ID
 * @param {string} entryId - Entry ID
 * @param {object} auditContext - Audit context
 * @returns {Promise<boolean>} Success
 */
export async function deleteEntry(userId, entryId, auditContext = {}) {
    // Verify ownership
    const existing = await prisma.vaultEntry.findFirst({
        where: { id: entryId, userId, deletedAt: null }
    });

    if (!existing) {
        return false;
    }

    // Soft delete
    await prisma.vaultEntry.update({
        where: { id: entryId },
        data: { deletedAt: new Date() }
    });

    // Audit log
    await logAuditEvent({
        userId,
        eventType: AuditEventType.VAULT_ENTRY_DELETE,
        resourceType: 'VaultEntry',
        resourceId: entryId,
        ...auditContext
    });

    return true;
}

/**
 * Gets vault statistics for a user
 */
export async function getStats(userId) {
    const [total, byCategory] = await Promise.all([
        prisma.vaultEntry.count({
            where: { userId, deletedAt: null }
        }),
        prisma.vaultEntry.groupBy({
            by: ['category'],
            where: { userId, deletedAt: null },
            _count: true
        })
    ]);

    return {
        total,
        byCategory: byCategory.reduce((acc, item) => {
            acc[item.category] = item._count;
            return acc;
        }, {})
    };
}

export default {
    createEntry,
    getEntries,
    getEntry,
    updateEntry,
    deleteEntry,
    getStats
};
