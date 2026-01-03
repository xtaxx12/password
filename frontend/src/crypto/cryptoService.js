/**
 * Client-Side Cryptography Service
 * Uses Web Crypto API for zero-knowledge encryption
 * 
 * SECURITY: All encryption happens in the browser
 * The server never sees plaintext passwords
 */

// Encryption configuration
const CONFIG = {
    PBKDF2_ITERATIONS: 100000,
    KEY_LENGTH: 256,
    IV_LENGTH: 16,
    SALT_LENGTH: 16,
    TAG_LENGTH: 128
};

/**
 * Derives an encryption key from the master password
 * @param {string} masterPassword - User's master password
 * @param {Uint8Array} salt - Salt for key derivation
 * @returns {Promise<CryptoKey>} Derived encryption key
 */
export async function deriveKey(masterPassword, salt) {
    const encoder = new TextEncoder();
    const passwordBuffer = encoder.encode(masterPassword);

    // Import password as key material
    const keyMaterial = await crypto.subtle.importKey(
        'raw',
        passwordBuffer,
        'PBKDF2',
        false,
        ['deriveKey']
    );

    // Derive AES-GCM key using PBKDF2
    const key = await crypto.subtle.deriveKey(
        {
            name: 'PBKDF2',
            salt: salt,
            iterations: CONFIG.PBKDF2_ITERATIONS,
            hash: 'SHA-256'
        },
        keyMaterial,
        { name: 'AES-GCM', length: CONFIG.KEY_LENGTH },
        false,
        ['encrypt', 'decrypt']
    );

    return key;
}

/**
 * Encrypts data using AES-256-GCM
 * @param {string} plaintext - Data to encrypt
 * @param {CryptoKey} key - Encryption key
 * @returns {Promise<{ciphertext: string, iv: string, salt: string}>}
 */
export async function encrypt(plaintext, key) {
    const encoder = new TextEncoder();
    const data = encoder.encode(plaintext);

    // Generate random IV (must be unique for each encryption)
    const iv = crypto.getRandomValues(new Uint8Array(CONFIG.IV_LENGTH));

    const ciphertext = await crypto.subtle.encrypt(
        {
            name: 'AES-GCM',
            iv: iv,
            tagLength: CONFIG.TAG_LENGTH
        },
        key,
        data
    );

    return {
        ciphertext: arrayBufferToBase64(ciphertext),
        iv: arrayBufferToBase64(iv)
    };
}

/**
 * Decrypts data using AES-256-GCM
 * @param {string} ciphertextB64 - Encrypted data (base64)
 * @param {string} ivB64 - Initialization vector (base64)
 * @param {CryptoKey} key - Decryption key
 * @returns {Promise<string>} Decrypted plaintext
 */
export async function decrypt(ciphertextB64, ivB64, key) {
    const ciphertext = base64ToArrayBuffer(ciphertextB64);
    const iv = base64ToArrayBuffer(ivB64);

    const plaintext = await crypto.subtle.decrypt(
        {
            name: 'AES-GCM',
            iv: iv,
            tagLength: CONFIG.TAG_LENGTH
        },
        key,
        ciphertext
    );

    const decoder = new TextDecoder();
    return decoder.decode(plaintext);
}

/**
 * Encrypts a vault entry object
 * @param {object} entry - Entry data (username, password, notes)
 * @param {CryptoKey} key - Encryption key
 * @returns {Promise<object>} Encrypted entry with metadata
 */
export async function encryptVaultEntry(entry, key) {
    const plaintext = JSON.stringify(entry);
    const { ciphertext, iv } = await encrypt(plaintext, key);

    return {
        encryptedData: ciphertext,
        iv: iv
    };
}

/**
 * Decrypts a vault entry object
 * @param {string} encryptedData - Encrypted data (base64)
 * @param {string} iv - IV (base64)
 * @param {CryptoKey} key - Decryption key
 * @returns {Promise<object>} Decrypted entry
 */
export async function decryptVaultEntry(encryptedData, iv, key) {
    const plaintext = await decrypt(encryptedData, iv, key);
    return JSON.parse(plaintext);
}

/**
 * Generates a random salt for key derivation
 * @returns {Uint8Array} Random salt
 */
export function generateSalt() {
    return crypto.getRandomValues(new Uint8Array(CONFIG.SALT_LENGTH));
}

/**
 * Generates a secure random password
 * @param {number} length - Password length
 * @param {object} options - Character options
 * @returns {string} Generated password
 */
export function generatePassword(length = 16, options = {}) {
    const {
        includeUppercase = true,
        includeLowercase = true,
        includeNumbers = true,
        includeSpecial = true
    } = options;

    let charset = '';
    if (includeLowercase) charset += 'abcdefghijklmnopqrstuvwxyz';
    if (includeUppercase) charset += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    if (includeNumbers) charset += '0123456789';
    if (includeSpecial) charset += '!@#$%^&*()_+-=[]{}|;:,.<>?';

    if (charset.length === 0) {
        charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    }

    const randomValues = crypto.getRandomValues(new Uint8Array(length));
    let password = '';

    for (let i = 0; i < length; i++) {
        password += charset[randomValues[i] % charset.length];
    }

    return password;
}

/**
 * Calculates password strength (0-5)
 * @param {string} password - Password to evaluate
 * @returns {{score: number, label: string, feedback: string[]}}
 */
export function calculatePasswordStrength(password) {
    let score = 0;
    const feedback = [];

    if (!password) {
        return { score: 0, label: 'Empty', feedback: ['Enter a password'] };
    }

    // Length scoring
    if (password.length >= 8) score++;
    if (password.length >= 12) score++;
    if (password.length >= 16) score++;

    // Character variety
    if (/[a-z]/.test(password)) score += 0.5;
    if (/[A-Z]/.test(password)) score += 0.5;
    if (/[0-9]/.test(password)) score += 0.5;
    if (/[^a-zA-Z0-9]/.test(password)) score += 0.5;

    // Penalties
    if (/(.)\1{2,}/.test(password)) {
        score -= 1;
        feedback.push('Avoid repeated characters');
    }

    score = Math.max(0, Math.min(5, Math.floor(score)));

    const labels = ['Very Weak', 'Weak', 'Fair', 'Good', 'Strong', 'Very Strong'];

    return {
        score,
        label: labels[score],
        feedback
    };
}

// Utility functions
function arrayBufferToBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
}

function base64ToArrayBuffer(base64) {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
}

export default {
    deriveKey,
    encrypt,
    decrypt,
    encryptVaultEntry,
    decryptVaultEntry,
    generateSalt,
    generatePassword,
    calculatePasswordStrength
};
