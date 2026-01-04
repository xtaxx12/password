import { jest } from '@jest/globals';

// Define mocks
const mockPrisma = {
    vaultEntry: {
        create: jest.fn(),
        findMany: jest.fn(),
        findFirst: jest.fn(),
        update: jest.fn(),
        count: jest.fn(),
        groupBy: jest.fn()
    }
};

const mockEncrypt = jest.fn((text) => ({
    ciphertext: `enc_${text}`,
    iv: 'iv',
    tag: 'tag'
}));
const mockDecrypt = jest.fn((text) => text ? text.replace('enc_', '') : null);

// Mock modules BEFORE importing the service under test
jest.unstable_mockModule('@prisma/client', () => ({
    PrismaClient: jest.fn(() => mockPrisma)
}));

jest.unstable_mockModule('./crypto.service.js', () => ({
    generateId: jest.fn(() => 'uuid-123'),
    encrypt: mockEncrypt,
    decrypt: mockDecrypt
}));

jest.unstable_mockModule('./audit.service.js', () => ({
    logAuditEvent: jest.fn(),
    AuditEventType: {
        VAULT_ENTRY_CREATE: 'CREATE',
        VAULT_ENTRY_READ: 'READ'
    }
}));

// Import service dynamically
const VaultService = await import('./vault.service.js');

describe('Vault Service', () => {
    const userId = 'user-123';

    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('createEntry', () => {
        it('should encrypt metadata and create entry', async () => {
            const entryData = {
                name: 'My Password',
                encryptedData: 'secret-data',
                iv: 'iv',
                tag: 'tag',
                category: 'social',
                url: 'http://facebook.com',
                notes: 'secret notes'
            };

            mockPrisma.vaultEntry.create.mockResolvedValue({
                id: 'entry-1',
                category: 'social',
                createdAt: new Date(),
                updatedAt: new Date()
            });

            const result = await VaultService.createEntry(userId, entryData);

            // Verify encryption was called for sensitive fields
            expect(mockEncrypt).toHaveBeenCalledWith('My Password');
            expect(mockEncrypt).toHaveBeenCalledWith('http://facebook.com');
            expect(mockEncrypt).toHaveBeenCalledWith('secret notes');

            // Verify DB call
            expect(mockPrisma.vaultEntry.create).toHaveBeenCalledWith({
                data: expect.objectContaining({
                    userId,
                    name: 'enc_My Password',
                    url: 'enc_http://facebook.com',
                    encryptedData: 'secret-data'
                })
            });

            expect(result).toHaveProperty('id', 'entry-1');
        });
    });

    describe('getAllEntries', () => {
        it('should retrieve and decrypt entries', async () => {
            mockPrisma.vaultEntry.findMany.mockResolvedValue([
                {
                    id: 'entry-1',
                    name: 'enc_Gmail',
                    nameIv: 'iv',
                    nameTag: 'tag',
                    category: 'email',
                    url: 'enc_google.com',
                    createdAt: new Date(),
                    updatedAt: new Date()
                }
            ]);

            const entries = await VaultService.getAllEntries(userId, {});

            expect(entries).toHaveLength(1);
            expect(entries[0].name).toBe('Gmail'); // Decrypted
            expect(entries[0].url).toBe('google.com'); // Decrypted
            expect(mockDecrypt).toHaveBeenCalledTimes(2);
        });
    });
});
