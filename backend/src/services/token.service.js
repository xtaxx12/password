/**
 * JWT Token Service
 * Handles access and refresh token generation/verification
 * 
 * SECURITY: Uses HS256 with separate secrets for each token type
 */

import * as jose from 'jose';
import { v4 as uuidv4 } from 'uuid';
import { securityConfig } from '../config/security.config.js';
import { getRedisClient } from '../utils/redis.js';

const { jwt: jwtConfig } = securityConfig;

// Token blacklist prefix
const BLACKLIST_PREFIX = 'token:blacklist:';
const TOKEN_FAMILY_PREFIX = 'token:family:';

/**
 * Generates an access token
 * @param {object} user - User object
 * @returns {Promise<string>} JWT access token
 */
export async function generateAccessToken(user) {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET);

    const token = await new jose.SignJWT({
        sub: user.id,
        email: user.email,
        type: 'access'
    })
        .setProtectedHeader({ alg: jwtConfig.algorithm })
        .setIssuedAt()
        .setExpirationTime(jwtConfig.accessTokenExpiry)
        .setIssuer(jwtConfig.issuer)
        .setAudience(jwtConfig.audience)
        .setJti(uuidv4())
        .sign(secret);

    return token;
}

/**
 * Generates a refresh token with family tracking
 * @param {object} user - User object
 * @param {string} familyId - Token family ID (for rotation detection)
 * @returns {Promise<{ token: string, familyId: string }>}
 */
export async function generateRefreshToken(user, familyId = null) {
    const secret = new TextEncoder().encode(process.env.JWT_REFRESH_SECRET);
    const newFamilyId = familyId || uuidv4();
    const tokenId = uuidv4();

    const token = await new jose.SignJWT({
        sub: user.id,
        type: 'refresh',
        family: newFamilyId
    })
        .setProtectedHeader({ alg: jwtConfig.algorithm })
        .setIssuedAt()
        .setExpirationTime(jwtConfig.refreshTokenExpiry)
        .setIssuer(jwtConfig.issuer)
        .setAudience(jwtConfig.audience)
        .setJti(tokenId)
        .sign(secret);

    // Store token family for rotation tracking
    const redis = getRedisClient();
    if (redis) {
        const familyKey = `${TOKEN_FAMILY_PREFIX}${newFamilyId}`;
        await redis.set(familyKey, tokenId, 'EX', 7 * 24 * 60 * 60); // 7 days
    }

    return { token, familyId: newFamilyId };
}

/**
 * Verifies an access token
 * @param {string} token - JWT token
 * @returns {Promise<object>} Token payload
 */
export async function verifyAccessToken(token) {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET);

    try {
        const { payload } = await jose.jwtVerify(token, secret, {
            issuer: jwtConfig.issuer,
            audience: jwtConfig.audience
        });

        // Check if token is blacklisted
        if (await isTokenBlacklisted(payload.jti)) {
            throw new Error('Token has been revoked');
        }

        return payload;
    } catch (error) {
        if (error.code === 'ERR_JWT_EXPIRED') {
            throw new Error('Token has expired');
        }
        throw new Error('Invalid token');
    }
}

/**
 * Verifies a refresh token with family validation
 * @param {string} token - Refresh token
 * @returns {Promise<object>} Token payload
 */
export async function verifyRefreshToken(token) {
    const secret = new TextEncoder().encode(process.env.JWT_REFRESH_SECRET);

    try {
        const { payload } = await jose.jwtVerify(token, secret, {
            issuer: jwtConfig.issuer,
            audience: jwtConfig.audience
        });

        if (payload.type !== 'refresh') {
            throw new Error('Invalid token type');
        }

        // Check if token is blacklisted
        if (await isTokenBlacklisted(payload.jti)) {
            throw new Error('Token has been revoked');
        }

        // Validate token family (detect reuse)
        const redis = getRedisClient();
        if (redis && payload.family) {
            const familyKey = `${TOKEN_FAMILY_PREFIX}${payload.family}`;
            const expectedTokenId = await redis.get(familyKey);

            if (expectedTokenId && expectedTokenId !== payload.jti) {
                // Token reuse detected! Invalidate entire family
                await invalidateTokenFamily(payload.family);
                throw new Error('Token reuse detected - all sessions invalidated');
            }
        }

        return payload;
    } catch (error) {
        if (error.code === 'ERR_JWT_EXPIRED') {
            throw new Error('Refresh token has expired');
        }
        throw error;
    }
}

/**
 * Blacklists a token (for logout)
 * @param {string} jti - Token ID
 * @param {number} expiresIn - Seconds until token would expire naturally
 */
export async function blacklistToken(jti, expiresIn = 3600) {
    const redis = getRedisClient();
    if (redis) {
        await redis.set(`${BLACKLIST_PREFIX}${jti}`, '1', 'EX', expiresIn);
    }
}

/**
 * Checks if a token is blacklisted
 * @param {string} jti - Token ID
 * @returns {Promise<boolean>}
 */
async function isTokenBlacklisted(jti) {
    const redis = getRedisClient();
    if (!redis) return false;

    const result = await redis.get(`${BLACKLIST_PREFIX}${jti}`);
    return result !== null;
}

/**
 * Invalidates all tokens in a family (security breach response)
 * @param {string} familyId - Token family ID
 */
export async function invalidateTokenFamily(familyId) {
    const redis = getRedisClient();
    if (redis) {
        await redis.del(`${TOKEN_FAMILY_PREFIX}${familyId}`);
        // Log security event
        console.warn(`[SECURITY] Token family ${familyId} invalidated due to reuse detection`);
    }
}

/**
 * Decodes a token without verification (for debugging)
 * SECURITY WARNING: Never trust decoded data without verification
 * @param {string} token - JWT token
 * @returns {object} Decoded payload
 */
export function decodeToken(token) {
    return jose.decodeJwt(token);
}

export default {
    generateAccessToken,
    generateRefreshToken,
    verifyAccessToken,
    verifyRefreshToken,
    blacklistToken,
    invalidateTokenFamily,
    decodeToken
};
