import { jest } from '@jest/globals';
import { encrypt, decrypt, generateId, hashPassword, verifyPassword } from './crypto.service.js';

describe('Crypto Service', () => {
    describe('Encryption/Decryption', () => {
        it('should encrypt and decrypt a string correctly', () => {
            const originalText = 'SuperSecretMessage123!';
            const encrypted = encrypt(originalText);

            expect(encrypted).toHaveProperty('ciphertext');
            expect(encrypted).toHaveProperty('iv');
            expect(encrypted).toHaveProperty('tag');

            const decrypted = decrypt(encrypted.ciphertext, encrypted.iv, encrypted.tag);
            expect(decrypted).toBe(originalText);
        });

        it('should produce different outputs for same input (due to IV)', () => {
            const text = 'SameMessage';
            const enc1 = encrypt(text);
            const enc2 = encrypt(text);

            expect(enc1.ciphertext).not.toBe(enc2.ciphertext);
            expect(enc1.iv).not.toBe(enc2.iv);
        });
    });

    describe('ID Generation', () => {
        it('should generate a valid UUID', () => {
            const id = generateId();
            expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
        });
    });
});
