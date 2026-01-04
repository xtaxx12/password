import { jest } from '@jest/globals';

// Mocks
const mockPrisma = {
    user: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn()
    }
};

const mockPassword = {
    hashPassword: jest.fn(),
    verifyPassword: jest.fn(),
    needsRehash: jest.fn()
};

const mockToken = {
    generateAccessToken: jest.fn(),
    generateRefreshToken: jest.fn(),
    verifyRefreshToken: jest.fn(),
    blacklistToken: jest.fn()
};

// Mock modules
jest.unstable_mockModule('@prisma/client', () => ({
    PrismaClient: jest.fn(() => mockPrisma)
}));
jest.unstable_mockModule('../services/password.service.js', () => mockPassword);
jest.unstable_mockModule('../services/token.service.js', () => mockToken);
jest.unstable_mockModule('../services/audit.service.js', () => ({
    logAuditEvent: jest.fn(),
    AuditEventType: {}
}));
jest.unstable_mockModule('../config/security.config.js', () => ({
    securityConfig: {
        cookie: {},
        accountLockout: { maxFailedAttempts: 5 }
    }
}));
jest.unstable_mockModule('../middleware/error.middleware.js', () => ({
    asyncHandler: (fn) => fn, // Bypass async handler wrapper
    UnauthorizedError: class extends Error { },
    ConflictError: class extends Error { }
}));
jest.unstable_mockModule('../utils/request.js', () => ({
    getClientIp: () => '127.0.0.1'
}));

const AuthController = await import('./auth.controller.js');

describe('Auth Controller', () => {
    let req, res;

    beforeEach(() => {
        jest.clearAllMocks();
        req = {
            body: {},
            validatedBody: {},
            headers: {}
        };
        res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn(),
            cookie: jest.fn()
        };
    });

    describe('register', () => {
        it('should register a new user successfully', async () => {
            req.validatedBody = { email: 'test@test.com', password: 'Password123!' };

            mockPrisma.user.findUnique.mockResolvedValue(null); // No previous user
            mockPassword.hashPassword.mockResolvedValue('hashed_pwd');
            mockPrisma.user.create.mockResolvedValue({ id: 'user-1', email: 'test@test.com' });

            await AuthController.register(req, res);

            expect(mockPrisma.user.create).toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(201);
            expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ userId: 'user-1' }));
        });

        it('should fail if email already exists', async () => {
            req.validatedBody = { email: 'existing@test.com' };
            mockPrisma.user.findUnique.mockResolvedValue({ id: 'user-1' });

            await expect(AuthController.register(req, res)).rejects.toThrow();
        });
    });

    describe('login', () => {
        it('should login successfully with valid credentials', async () => {
            req.validatedBody = { email: 'test@test.com', password: 'valid' };

            const user = {
                id: 'user-1',
                email: 'test@test.com',
                passwordHash: 'hash',
                failedLoginAttempts: 0
            };

            mockPrisma.user.findUnique.mockResolvedValue(user);
            mockPassword.verifyPassword.mockResolvedValue(true);
            mockToken.generateAccessToken.mockResolvedValue('access-token');
            mockToken.generateRefreshToken.mockResolvedValue({ token: 'refresh', familyId: 'f1' });

            await AuthController.login(req, res);

            expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ accessToken: 'access-token' }));
            expect(res.cookie).toHaveBeenCalled();
        });

        it('should reject invalid credentials', async () => {
            req.validatedBody = { email: 'test@test.com', password: 'wrong' };

            const user = {
                id: 'user-1',
                passwordHash: 'hash',
                failedLoginAttempts: 0
            };

            mockPrisma.user.findUnique.mockResolvedValue(user);
            mockPassword.verifyPassword.mockResolvedValue(false); // Invalid password
            mockPrisma.user.update.mockResolvedValue({});

            await expect(AuthController.login(req, res)).rejects.toThrow();

            // Should increment failed attempts
            expect(mockPrisma.user.update).toHaveBeenCalledWith(expect.objectContaining({
                data: expect.objectContaining({ failedLoginAttempts: 1 })
            }));
        });
    });
});
