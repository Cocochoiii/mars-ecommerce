import { LRUCache } from 'lru-cache';
import { redisClient } from '../config/redis';
import { logger } from '../utils/logger';

interface CacheOptions {
  ttl?: number;
  local?: boolean;
  redis?: boolean;
}

interface CacheStats {
  localHits: number;
  localMisses: number;
  redisHits: number;
  redisMisses: number;
  sets: number;
  deletes: number;
}

class CacheService {
  private static instance: CacheService;
  private localCache: LRUCache<string, string>;
  private stats: CacheStats = {
    localHits: 0,
    localMisses: 0,
    redisHits: 0,
    redisMisses: 0,
    sets: 0,
    deletes: 0,
  };
  private defaultTTL = 300;

  private constructor() {
    this.localCache = new LRUCache<string, string>({
      max: 1000,
      ttl: 1000 * 60 * 5,
      updateAgeOnGet: true,
      updateAgeOnHas: true,
    });

    logger.info('CacheService initialized');
  }

  public static getInstance(): CacheService {
    if (!CacheService.instance) {
      CacheService.instance = new CacheService();
    }
    return CacheService.instance;
  }

  public async get<T>(key: string, options: CacheOptions = {}): Promise<T | null> {
    const { local = true, redis = true } = options;

    if (local) {
      const localValue = this.localCache.get(key);
      if (localValue) {
        this.stats.localHits++;
        logger.debug(`Cache local hit: ${key}`);
        return JSON.parse(localValue) as T;
      }
      this.stats.localMisses++;
    }

    if (redis) {
      try {
        const redisValue = await redisClient.get(key);
        if (redisValue) {
          this.stats.redisHits++;
          logger.debug(`Cache redis hit: ${key}`);

          if (local) {
            this.localCache.set(key, redisValue);
          }

          return JSON.parse(redisValue) as T;
        }
        this.stats.redisMisses++;
      } catch (error) {
        logger.error('Redis cache get error:', error);
      }
    }

    return null;
  }

  public async set<T>(
    key: string,
    value: T,
    options: CacheOptions = {}
  ): Promise<void> {
    const { ttl = this.defaultTTL, local = true, redis = true } = options;
    const serialized = JSON.stringify(value);

    if (local) {
      this.localCache.set(key, serialized, { ttl: ttl * 1000 });
    }

    if (redis) {
      try {
        await redisClient.set(key, serialized, ttl);
      } catch (error) {
        logger.error('Redis cache set error:', error);
      }
    }

    this.stats.sets++;
    logger.debug(`Cache set: ${key}`, { ttl, local, redis });
  }

  public async delete(key: string): Promise<void> {
    this.localCache.delete(key);

    try {
      await redisClient.del(key);
    } catch (error) {
      logger.error('Redis cache delete error:', error);
    }

    this.stats.deletes++;
    logger.debug(`Cache delete: ${key}`);
  }

  public async deletePattern(pattern: string): Promise<void> {
    try {
      const keys = await redisClient.keys(pattern);
      for (const key of keys) {
        await redisClient.del(key);
        this.localCache.delete(key);
      }
      logger.debug(`Cache pattern delete: ${pattern}`, { keysDeleted: keys.length });
    } catch (error) {
      logger.error('Redis cache pattern delete error:', error);
    }
  }

  public async getOrSet<T>(
    key: string,
    fetcher: () => Promise<T>,
    options: CacheOptions = {}
  ): Promise<T> {
    const cached = await this.get<T>(key, options);
    if (cached !== null) {
      return cached;
    }

    const value = await fetcher();
    await this.set(key, value, options);
    return value;
  }

  public async invalidateUser(userId: string): Promise<void> {
    await this.deletePattern(`user:${userId}:*`);
    await this.delete(`user:${userId}`);
  }

  public async invalidateProduct(productId: string): Promise<void> {
    await this.deletePattern(`product:${productId}:*`);
    await this.delete(`product:${productId}`);
    await this.deletePattern(`products:*`);
  }

  public async invalidateCategory(categoryId: string): Promise<void> {
    await this.deletePattern(`category:${categoryId}:*`);
    await this.delete(`category:${categoryId}`);
    await this.deletePattern(`categories:*`);
  }

  public async invalidateCart(userId?: string, sessionId?: string): Promise<void> {
    if (userId) {
      await this.delete(`cart:user:${userId}`);
    }
    if (sessionId) {
      await this.delete(`cart:session:${sessionId}`);
    }
  }

  public clearLocal(): void {
    this.localCache.clear();
    logger.info('Local cache cleared');
  }

  public getStats(): CacheStats {
    return { ...this.stats };
  }

  public resetStats(): void {
    this.stats = {
      localHits: 0,
      localMisses: 0,
      redisHits: 0,
      redisMisses: 0,
      sets: 0,
      deletes: 0,
    };
  }

  public getHitRatio(): { local: number; redis: number; overall: number } {
    const localTotal = this.stats.localHits + this.stats.localMisses;
    const redisTotal = this.stats.redisHits + this.stats.redisMisses;
    const overallHits = this.stats.localHits + this.stats.redisHits;
    const overallTotal = localTotal + redisTotal;

    return {
      local: localTotal > 0 ? this.stats.localHits / localTotal : 0,
      redis: redisTotal > 0 ? this.stats.redisHits / redisTotal : 0,
      overall: overallTotal > 0 ? overallHits / overallTotal : 0,
    };
  }
}

export const cacheService = CacheService.getInstance();
export default cacheService;
