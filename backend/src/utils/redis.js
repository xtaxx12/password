/**
 * Redis Client Utility
 * Handles Redis connection for sessions and rate limiting
 */

import Redis from 'ioredis';
import { logger } from './logger.js';

let redisClient = null;

/**
 * Initialize Redis connection
 */
export function initRedis() {
    const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';

    redisClient = new Redis(redisUrl, {
        maxRetriesPerRequest: 3,
        retryDelayOnFailover: 100,
        enableReadyCheck: true,
        lazyConnect: true
    });

    redisClient.on('connect', () => {
        logger.info('Redis connected');
    });

    redisClient.on('error', (error) => {
        logger.error('Redis error', { error: error.message });
    });

    redisClient.on('close', () => {
        logger.warn('Redis connection closed');
    });

    return redisClient.connect().catch(err => {
        logger.warn('Redis connection failed, running without Redis', { error: err.message });
        redisClient = null;
    });
}

/**
 * Get Redis client instance
 */
export function getRedisClient() {
    return redisClient;
}

/**
 * Close Redis connection
 */
export async function closeRedis() {
    if (redisClient) {
        await redisClient.quit();
        redisClient = null;
        logger.info('Redis connection closed');
    }
}

export default { initRedis, getRedisClient, closeRedis };
