import { logger } from '../utils/logger';

export enum RetryStrategy {
  FIXED = 'FIXED',
  EXPONENTIAL = 'EXPONENTIAL',
  LINEAR = 'LINEAR',
  FIBONACCI = 'FIBONACCI',
}

export interface RetryConfig {
  maxAttempts: number;
  baseDelay: number;
  maxDelay?: number;
  strategy: RetryStrategy;
  jitter?: boolean;
  jitterFactor?: number;
  retryCondition?: (error: Error) => boolean;
}

export interface RetryStats {
  totalAttempts: number;
  successfulAttempts: number;
  failedAttempts: number;
  lastAttemptTime?: Date;
  averageAttempts: number;
}

const defaultConfig: RetryConfig = {
  maxAttempts: 3,
  baseDelay: 1000,
  maxDelay: 30000,
  strategy: RetryStrategy.EXPONENTIAL,
  jitter: true,
  jitterFactor: 0.1,
};

export class Retry {
  private config: RetryConfig;
  private stats: RetryStats = {
    totalAttempts: 0,
    successfulAttempts: 0,
    failedAttempts: 0,
    averageAttempts: 0,
  };
  private attemptCounts: number[] = [];
  private readonly maxAttemptsSamples = 100;

  constructor(config: Partial<RetryConfig> = {}) {
    this.config = { ...defaultConfig, ...config };
  }

  public async execute<T>(operation: () => Promise<T>, context?: string): Promise<T> {
    let lastError: Error | null = null;
    let attempts = 0;

    while (attempts < this.config.maxAttempts) {
      attempts++;
      this.stats.totalAttempts++;
      this.stats.lastAttemptTime = new Date();

      try {
        const result = await operation();
        this.recordSuccess(attempts);
        return result;
      } catch (error) {
        lastError = error as Error;

        if (this.config.retryCondition && !this.config.retryCondition(lastError)) {
          this.stats.failedAttempts++;
          throw lastError;
        }

        if (attempts >= this.config.maxAttempts) {
          this.stats.failedAttempts++;
          logger.error(`Retry exhausted after ${attempts} attempts`, {
            context,
            error: lastError.message,
          });
          throw lastError;
        }

        const delay = this.calculateDelay(attempts);
        logger.warn(`Retry attempt ${attempts}/${this.config.maxAttempts}`, {
          context,
          delay,
          error: lastError.message,
        });

        await this.sleep(delay);
      }
    }

    throw lastError || new Error('Retry failed with unknown error');
  }

  private calculateDelay(attempt: number): number {
    let delay: number;

    switch (this.config.strategy) {
      case RetryStrategy.FIXED:
        delay = this.config.baseDelay;
        break;

      case RetryStrategy.LINEAR:
        delay = this.config.baseDelay * attempt;
        break;

      case RetryStrategy.EXPONENTIAL:
        delay = this.config.baseDelay * Math.pow(2, attempt - 1);
        break;

      case RetryStrategy.FIBONACCI:
        delay = this.config.baseDelay * this.fibonacci(attempt);
        break;

      default:
        delay = this.config.baseDelay;
    }

    if (this.config.jitter) {
      const jitterRange = delay * (this.config.jitterFactor || 0.1);
      delay += Math.random() * jitterRange * 2 - jitterRange;
    }

    if (this.config.maxDelay) {
      delay = Math.min(delay, this.config.maxDelay);
    }

    return Math.round(delay);
  }

  private fibonacci(n: number): number {
    if (n <= 1) return 1;
    let a = 1,
      b = 1;
    for (let i = 2; i < n; i++) {
      const temp = a + b;
      a = b;
      b = temp;
    }
    return b;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  private recordSuccess(attempts: number): void {
    this.stats.successfulAttempts++;
    this.attemptCounts.push(attempts);

    if (this.attemptCounts.length > this.maxAttemptsSamples) {
      this.attemptCounts.shift();
    }

    this.stats.averageAttempts =
      this.attemptCounts.reduce((a, b) => a + b, 0) / this.attemptCounts.length;
  }

  public getStats(): RetryStats {
    return { ...this.stats };
  }

  public resetStats(): void {
    this.stats = {
      totalAttempts: 0,
      successfulAttempts: 0,
      failedAttempts: 0,
      averageAttempts: 0,
    };
    this.attemptCounts = [];
  }
}

export const dbRetry = new Retry({
  maxAttempts: 5,
  baseDelay: 500,
  maxDelay: 10000,
  strategy: RetryStrategy.EXPONENTIAL,
  jitter: true,
});

export const apiRetry = new Retry({
  maxAttempts: 3,
  baseDelay: 1000,
  maxDelay: 5000,
  strategy: RetryStrategy.EXPONENTIAL,
  jitter: true,
});

export const mqRetry = new Retry({
  maxAttempts: 5,
  baseDelay: 2000,
  maxDelay: 30000,
  strategy: RetryStrategy.EXPONENTIAL,
  jitter: true,
});

export const cacheRetry = new Retry({
  maxAttempts: 2,
  baseDelay: 100,
  maxDelay: 500,
  strategy: RetryStrategy.FIXED,
  jitter: false,
});

export default {
  Retry,
  RetryStrategy,
  dbRetry,
  apiRetry,
  mqRetry,
  cacheRetry,
};
