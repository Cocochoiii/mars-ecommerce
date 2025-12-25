import { Request, Response, NextFunction } from 'express';
import { redisClient } from '../config/redis';
import { logger } from '../utils/logger';
import config from '../config';

interface TokenBucketConfig {
  bucketSize: number;
  refillRate: number;
  refillInterval: number;
}

interface BucketState {
  tokens: number;
  lastRefill: number;
}

const defaultConfig: TokenBucketConfig = {
  bucketSize: config.rateLimit.maxRequests,
  refillRate: 10,
  refillInterval: 60000,
};

const getBucketKey = (identifier: string, prefix: string): string => {
  return `ratelimit:${prefix}:${identifier}`;
};

const getIdentifier = (req: Request): string => {
  const forwarded = req.headers['x-forwarded-for'];
  const ip = forwarded
    ? (Array.isArray(forwarded) ? forwarded[0] : forwarded.split(',')[0])
    : req.ip || req.socket.remoteAddress || 'unknown';
  return ip;
};

export const createTokenBucketLimiter = (
  prefix: string,
  bucketConfig: Partial<TokenBucketConfig> = {}
) => {
  const cfg: TokenBucketConfig = { ...defaultConfig, ...bucketConfig };

  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const identifier = getIdentifier(req);
    const key = getBucketKey(identifier, prefix);

    try {
      const bucketData = await redisClient.get(key);
      let bucket: BucketState;

      if (bucketData) {
        bucket = JSON.parse(bucketData);
      } else {
        bucket = {
          tokens: cfg.bucketSize,
          lastRefill: Date.now(),
        };
      }

      const now = Date.now();
      const timePassed = now - bucket.lastRefill;
      const refillCount = Math.floor(timePassed / cfg.refillInterval);

      if (refillCount > 0) {
        bucket.tokens = Math.min(cfg.bucketSize, bucket.tokens + refillCount * cfg.refillRate);
        bucket.lastRefill = now;
      }

      res.setHeader('X-RateLimit-Limit', cfg.bucketSize);
      res.setHeader('X-RateLimit-Remaining', Math.max(0, bucket.tokens - 1));
      res.setHeader('X-RateLimit-Reset', Math.ceil((bucket.lastRefill + cfg.refillInterval) / 1000));

      if (bucket.tokens < 1) {
        const retryAfter = Math.ceil((cfg.refillInterval - timePassed % cfg.refillInterval) / 1000);
        res.setHeader('Retry-After', retryAfter);

        logger.warn(`Rate limit exceeded for ${identifier} on ${prefix}`);

        res.status(429).json({
          success: false,
          error: {
            message: 'Too many requests. Please try again later.',
            code: 'RATE_LIMIT_EXCEEDED',
            retryAfter,
          },
        });
        return;
      }

      bucket.tokens -= 1;
      await redisClient.set(key, JSON.stringify(bucket), Math.ceil(cfg.refillInterval / 1000) * 2);

      next();
    } catch (error) {
      logger.error('Rate limiter error:', error);
      next();
    }
  };
};

export const generalLimiter = createTokenBucketLimiter('general', {
  bucketSize: 100,
  refillRate: 10,
  refillInterval: 60000,
});

export const authLimiter = createTokenBucketLimiter('auth', {
  bucketSize: 10,
  refillRate: 2,
  refillInterval: 60000,
});

export const apiLimiter = createTokenBucketLimiter('api', {
  bucketSize: 60,
  refillRate: 10,
  refillInterval: 60000,
});

export const graphqlLimiter = createTokenBucketLimiter('graphql', {
  bucketSize: 100,
  refillRate: 20,
  refillInterval: 60000,
});

export default {
  createTokenBucketLimiter,
  generalLimiter,
  authLimiter,
  apiLimiter,
  graphqlLimiter,
};
