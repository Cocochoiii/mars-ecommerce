import Redis from 'ioredis';
import config from './index';
import { logger } from '../utils/logger';

class RedisClient {
  private static instance: RedisClient;
  private client: Redis | null = null;
  private subscriber: Redis | null = null;
  private publisher: Redis | null = null;
  private connected: boolean = false;

  private constructor() {
    this.initializeConnections();
  }

  public static getInstance(): RedisClient {
    if (!RedisClient.instance) {
      RedisClient.instance = new RedisClient();
    }
    return RedisClient.instance;
  }

  private createConnection(name: string): Redis {
    const options: Redis.RedisOptions = {
      host: config.redis.host,
      port: config.redis.port,
      db: config.redis.db,
      retryStrategy: (times: number) => {
        if (times > 3) {
          logger.warn(`Redis ${name} retry limit reached`);
          return null;
        }
        return Math.min(times * 200, 2000);
      },
      maxRetriesPerRequest: 3,
      lazyConnect: true,
      enableReadyCheck: true,
      connectTimeout: 10000,
    };

    if (config.redis.password) {
      options.password = config.redis.password;
    }

    const client = new Redis(options);

    client.on('connect', () => {
      logger.info(`Redis ${name} connected`);
      this.connected = true;
    });

    client.on('error', (error: Error) => {
      logger.error(`Redis ${name} error:`, error.message);
      this.connected = false;
    });

    client.on('close', () => {
      logger.warn(`Redis ${name} connection closed`);
      this.connected = false;
    });

    return client;
  }

  private initializeConnections(): void {
    this.client = this.createConnection('client');
    this.subscriber = this.createConnection('subscriber');
    this.publisher = this.createConnection('publisher');
  }

  public getClient(): Redis {
    if (!this.client) {
      this.client = this.createConnection('client');
    }
    return this.client;
  }

  public getSubscriber(): Redis {
    if (!this.subscriber) {
      this.subscriber = this.createConnection('subscriber');
    }
    return this.subscriber;
  }

  public getPublisher(): Redis {
    if (!this.publisher) {
      this.publisher = this.createConnection('publisher');
    }
    return this.publisher;
  }

  public async get(key: string): Promise<string | null> {
    try {
      return await this.getClient().get(key);
    } catch (error) {
      logger.error('Redis get error:', error);
      return null;
    }
  }

  public async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    try {
      if (ttlSeconds) {
        await this.getClient().setex(key, ttlSeconds, value);
      } else {
        await this.getClient().set(key, value);
      }
    } catch (error) {
      logger.error('Redis set error:', error);
    }
  }

  public async del(key: string): Promise<void> {
    try {
      await this.getClient().del(key);
    } catch (error) {
      logger.error('Redis del error:', error);
    }
  }

  public async exists(key: string): Promise<boolean> {
    try {
      const result = await this.getClient().exists(key);
      return result === 1;
    } catch (error) {
      logger.error('Redis exists error:', error);
      return false;
    }
  }

  public async hget(key: string, field: string): Promise<string | null> {
    try {
      return await this.getClient().hget(key, field);
    } catch (error) {
      logger.error('Redis hget error:', error);
      return null;
    }
  }

  public async hset(key: string, field: string, value: string): Promise<void> {
    try {
      await this.getClient().hset(key, field, value);
    } catch (error) {
      logger.error('Redis hset error:', error);
    }
  }

  public async hgetall(key: string): Promise<Record<string, string>> {
    try {
      return await this.getClient().hgetall(key);
    } catch (error) {
      logger.error('Redis hgetall error:', error);
      return {};
    }
  }

  public async publish(channel: string, message: string): Promise<void> {
    try {
      await this.getPublisher().publish(channel, message);
    } catch (error) {
      logger.error('Redis publish error:', error);
    }
  }

  public async subscribe(channel: string, callback: (message: string) => void): Promise<void> {
    try {
      await this.getSubscriber().subscribe(channel);
      this.getSubscriber().on('message', (ch: string, msg: string) => {
        if (ch === channel) {
          callback(msg);
        }
      });
    } catch (error) {
      logger.error('Redis subscribe error:', error);
    }
  }

  public async incr(key: string): Promise<number> {
    try {
      return await this.getClient().incr(key);
    } catch (error) {
      logger.error('Redis incr error:', error);
      return 0;
    }
  }

  public async expire(key: string, seconds: number): Promise<void> {
    try {
      await this.getClient().expire(key, seconds);
    } catch (error) {
      logger.error('Redis expire error:', error);
    }
  }

  public async keys(pattern: string): Promise<string[]> {
    try {
      return await this.getClient().keys(pattern);
    } catch (error) {
      logger.error('Redis keys error:', error);
      return [];
    }
  }

  public async ping(): Promise<string> {
    try {
      return await this.getClient().ping();
    } catch (error) {
      logger.error('Redis ping error:', error);
      throw error;
    }
  }

  public async quit(): Promise<void> {
    try {
      if (this.client) {
        await this.client.quit();
        this.client = null;
      }
      if (this.subscriber) {
        await this.subscriber.quit();
        this.subscriber = null;
      }
      if (this.publisher) {
        await this.publisher.quit();
        this.publisher = null;
      }
      logger.info('Redis connections closed');
    } catch (error) {
      logger.error('Redis quit error:', error);
    }
  }

  public isConnected(): boolean {
    return this.connected;
  }
}

export const redisClient = RedisClient.getInstance();
export default redisClient;
