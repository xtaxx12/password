/**
 * Cryptography Service
 * Handles all encryption/decryption operations
 * 
 * Uses AES-256-GCM for authenticated encryption
 * SECURITY: Each encryption uses a unique IV
 */

import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import { securityConfig } from '../config/security.config.js';

const { encryption } = securityConfig;

/**
 * Generates a unique identifier (UUID v4)
 * @returns {string} UUID
 */
export function generateId() {
    return uuidv4();
}

/**
 * Encrypts data using AES-256-GCM
 * @param {string} plaintext - Data to encrypt
 * @param {Buffer} key - 32-byte encryption key
 * @returns {{ ciphertext: string, iv: string, tag: string }}
 */
export function encrypt(plaintext, key = getEncryptionKey()) {
    if (!plaintext || typeof plaintext !== 'string') {
        throw new Error('Plaintext must be a non-empty string');
    }

    // Generate random IV for each encryption (NEVER reuse IVs)
    const iv = crypto.randomBytes(encryption.ivLength);

    const cipher = crypto.createCipheriv(
        encryption.algorithm,
        key,
        iv,
        { authTagLength: encryption.tagLength }
    );

    let ciphertext = cipher.update(plaintext, 'utf8', 'base64');
    ciphertext += cipher.final('base64');

    const tag = cipher.getAuthTag();

    return {
        ciphertext,
        iv: iv.toString('base64'),
        tag: tag.toString('base64')
    };
}

/**
 * Decrypts data using AES-256-GCM
 * @param {string} ciphertext - Encrypted data (base64)
 * @param {string} iv - Initialization vector (base64)
 * @param {string} tag - Authentication tag (base64)
 * @param {Buffer} key - 32-byte encryption key
 * @returns {string} Decrypted plaintext
 */
export function decrypt(ciphertext, iv, tag, key = getEncryptionKey()) {
    if (!ciphertext || !iv || !tag) {
        throw new Error('Missing required decryption parameters');
    }

    const decipher = crypto.createDecipheriv(
        encryption.algorithm,
        key,
        Buffer.from(iv, 'base64'),
        { authTagLength: encryption.tagLength }
    );

    decipher.setAuthTag(Buffer.from(tag, 'base64'));

    let plaintext = decipher.update(ciphertext, 'base64', 'utf8');
    plaintext += decipher.final('utf8');

    return plaintext;
}

/**
 * Encrypts an object (serializes to JSON first)
 * @param {object} data - Object to encrypt
 * @param {Buffer} key - Encryption key
 * @returns {{ ciphertext: string, iv: string, tag: string }}
 */
export function encryptObject(data, key = getEncryptionKey()) {
    const plaintext = JSON.stringify(data);
    return encrypt(plaintext, key);
}

/**
 * Decrypts and parses JSON object
 * @param {string} ciphertext - Encrypted data
 * @param {string} iv - Initialization vector
 * @param {string} tag - Authentication tag
 * @param {Buffer} key - Encryption key
 * @returns {object} Decrypted object
 */
export function decryptObject(ciphertext, iv, tag, key = getEncryptionKey()) {
    const plaintext = decrypt(ciphertext, iv, tag, key);
    return JSON.parse(plaintext);
}

/**
 * Gets the server encryption key from environment
 * @returns {Buffer} 32-byte key
 */
function getEncryptionKey() {
    const keyString = process.env.ENCRYPTION_KEY;

    if (!keyString) {
        throw new Error('ENCRYPTION_KEY environment variable not set');
    }

    // Convert base64 key to buffer
    const key = Buffer.from(keyString, 'base64');

    if (key.length !== encryption.keyLength) {
        throw new Error(`Encryption key must be ${encryption.keyLength} bytes`);
    }

    return key;
}

/**
 * Generates a secure random key
 * @param {number} length - Key length in bytes
 * @returns {string} Base64-encoded key
 */
export function generateKey(length = 32) {
    return crypto.randomBytes(length).toString('base64');
}

/**
 * Creates a hash of data (for non-reversible storage)
 * @param {string} data - Data to hash
 * @returns {string} SHA-256 hash
 */
export function hash(data) {
    return crypto.createHash('sha256').update(data).digest('hex');
}

/**
 * Generates a cryptographically secure random string
 * @param {number} length - Length in bytes
 * @returns {string} Hex-encoded random string
 */
export function generateSecureRandom(length = 32) {
    return crypto.randomBytes(length).toString('hex');
}

/**
 * Constant-time string comparison (prevents timing attacks)
 * @param {string} a - First string
 * @param {string} b - Second string
 * @returns {boolean} True if equal
 */
export function secureCompare(a, b) {
    if (typeof a !== 'string' || typeof b !== 'string') {
        return false;
    }

    const bufA = Buffer.from(a);
    const bufB = Buffer.from(b);

    if (bufA.length !== bufB.length) {
        return false;
    }

    return crypto.timingSafeEqual(bufA, bufB);
}

export default {
    encrypt,
    decrypt,
    encryptObject,
    decryptObject,
    generateKey,
    hash,
    generateSecureRandom,
    secureCompare,
    generateId
};
