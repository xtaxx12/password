/**
 * Password Service
 * Handles password hashing and verification using Argon2id
 * 
 * SECURITY: Uses Argon2id (memory-hard, side-channel resistant)
 */

import argon2 from 'argon2';
import { securityConfig } from '../config/security.config.js';
import { generateSecureRandom } from './crypto.service.js';

const { argon2: argon2Config, password: passwordConfig } = securityConfig;

/**
 * Hashes a password using Argon2id
 * @param {string} password - Plain text password
 * @returns {Promise<string>} Hashed password
 */
export async function hashPassword(password) {
    validatePassword(password);

    // Add pepper for additional security layer
    const pepperedPassword = password + process.env.PEPPER;

    const hash = await argon2.hash(pepperedPassword, {
        type: argon2.argon2id,
        memoryCost: argon2Config.memoryCost,
        timeCost: argon2Config.timeCost,
        parallelism: argon2Config.parallelism,
        hashLength: argon2Config.hashLength,
        saltLength: argon2Config.saltLength
    });

    return hash;
}

/**
 * Verifies a password against its hash
 * @param {string} password - Plain text password
 * @param {string} hash - Stored hash
 * @returns {Promise<boolean>} True if password matches
 */
export async function verifyPassword(password, hash) {
    if (!password || !hash) {
        return false;
    }

    const pepperedPassword = password + process.env.PEPPER;

    try {
        return await argon2.verify(hash, pepperedPassword);
    } catch (error) {
        // Log error but don't expose details
        console.error('[PASSWORD] Verification error:', error.message);
        return false;
    }
}

/**
 * Checks if a password hash needs rehashing (algorithm upgrade)
 * @param {string} hash - Current password hash
 * @returns {Promise<boolean>} True if rehash needed
 */
export async function needsRehash(hash) {
    return argon2.needsRehash(hash, {
        type: argon2.argon2id,
        memoryCost: argon2Config.memoryCost,
        timeCost: argon2Config.timeCost
    });
}

/**
 * Validates password against security policy
 * @param {string} password - Password to validate
 * @throws {Error} If password doesn't meet requirements
 */
export function validatePassword(password) {
    const errors = [];

    if (!password || typeof password !== 'string') {
        throw new Error('Password is required');
    }

    if (password.length < passwordConfig.minLength) {
        errors.push(`Password must be at least ${passwordConfig.minLength} characters`);
    }

    if (password.length > passwordConfig.maxLength) {
        errors.push(`Password must not exceed ${passwordConfig.maxLength} characters`);
    }

    if (passwordConfig.requireUppercase && !/[A-Z]/.test(password)) {
        errors.push('Password must contain at least one uppercase letter');
    }

    if (passwordConfig.requireLowercase && !/[a-z]/.test(password)) {
        errors.push('Password must contain at least one lowercase letter');
    }

    if (passwordConfig.requireNumbers && !/[0-9]/.test(password)) {
        errors.push('Password must contain at least one number');
    }

    if (passwordConfig.requireSpecial) {
        const specialRegex = new RegExp(`[${escapeRegex(passwordConfig.specialChars)}]`);
        if (!specialRegex.test(password)) {
            errors.push('Password must contain at least one special character');
        }
    }

    if (errors.length > 0) {
        const error = new Error('Password does not meet requirements');
        error.details = errors;
        throw error;
    }
}

/**
 * Calculates password strength score
 * @param {string} password - Password to evaluate
 * @returns {{ score: number, feedback: string[] }}
 */
export function calculatePasswordStrength(password) {
    let score = 0;
    const feedback = [];

    if (!password) {
        return { score: 0, feedback: ['Password is empty'] };
    }

    // Length scoring
    if (password.length >= 8) score += 1;
    if (password.length >= 12) score += 1;
    if (password.length >= 16) score += 1;
    if (password.length >= 20) score += 1;

    // Character variety
    if (/[a-z]/.test(password)) score += 1;
    if (/[A-Z]/.test(password)) score += 1;
    if (/[0-9]/.test(password)) score += 1;
    if (/[^a-zA-Z0-9]/.test(password)) score += 2;

    // Penalize patterns
    if (/(.)\1{2,}/.test(password)) {
        score -= 1;
        feedback.push('Avoid repeated characters');
    }

    if (/^[a-zA-Z]+$/.test(password)) {
        score -= 1;
        feedback.push('Add numbers or symbols');
    }

    // Normalize score to 0-5
    score = Math.max(0, Math.min(5, score));

    const strengthLabels = ['Very Weak', 'Weak', 'Fair', 'Good', 'Strong', 'Very Strong'];

    return {
        score,
        label: strengthLabels[score],
        feedback
    };
}

/**
 * Generates a secure random password
 * @param {number} length - Password length
 * @param {object} options - Generation options
 * @returns {string} Generated password
 */
export function generateSecurePassword(length = 16, options = {}) {
    const {
        includeUppercase = true,
        includeLowercase = true,
        includeNumbers = true,
        includeSpecial = true,
        excludeAmbiguous = true
    } = options;

    let charset = '';
    const lowercase = 'abcdefghijklmnopqrstuvwxyz';
    const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const numbers = '0123456789';
    const special = '!@#$%^&*()_+-=[]{}|;:,.<>?';
    const ambiguous = 'l1Io0O';

    if (includeLowercase) charset += lowercase;
    if (includeUppercase) charset += uppercase;
    if (includeNumbers) charset += numbers;
    if (includeSpecial) charset += special;

    if (excludeAmbiguous) {
        charset = charset.split('').filter(c => !ambiguous.includes(c)).join('');
    }

    if (charset.length === 0) {
        throw new Error('At least one character type must be included');
    }

    // Generate cryptographically secure random password
    const randomBytes = Buffer.from(generateSecureRandom(length), 'hex');
    let password = '';

    for (let i = 0; i < length; i++) {
        password += charset[randomBytes[i] % charset.length];
    }

    return password;
}

/**
 * Escapes special regex characters
 */
function escapeRegex(string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export default {
    hashPassword,
    verifyPassword,
    needsRehash,
    validatePassword,
    calculatePasswordStrength,
    generateSecurePassword
};
