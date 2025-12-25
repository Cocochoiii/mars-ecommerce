import { logger } from '../utils/logger';

export enum CircuitState {
  CLOSED = 'CLOSED',
  OPEN = 'OPEN',
  HALF_OPEN = 'HALF_OPEN',
}

export interface CircuitBreakerConfig {
  failureThreshold: number;
  successThreshold: number;
  timeout: number;
  monitorInterval?: number;
}

export interface CircuitBreakerMetrics {
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  lastFailureTime?: Date;
  lastSuccessTime?: Date;
  averageResponseTime: number;
  state: CircuitState;
}

export class CircuitBreaker {
  private state: CircuitState = CircuitState.CLOSED;
  private failureCount: number = 0;
  private successCount: number = 0;
  private lastFailureTime?: Date;
  private nextRetryTime?: Date;
  private totalRequests: number = 0;
  private successfulRequests: number = 0;
  private failedRequests: number = 0;
  private responseTimes: number[] = [];
  private readonly maxResponseTimesSamples = 100;

  constructor(
    private readonly name: string,
    private readonly config: CircuitBreakerConfig
  ) {
    logger.debug(`CircuitBreaker '${name}' initialized`, config);
  }

  public async execute<T>(operation: () => Promise<T>): Promise<T> {
    if (this.state === CircuitState.OPEN) {
      if (this.shouldAttemptReset()) {
        this.state = CircuitState.HALF_OPEN;
        logger.info(`CircuitBreaker '${this.name}' entering HALF_OPEN state`);
      } else {
        throw new Error(`CircuitBreaker '${this.name}' is OPEN`);
      }
    }

    const startTime = Date.now();
    this.totalRequests++;

    try {
      const result = await operation();
      this.onSuccess(Date.now() - startTime);
      return result;
    } catch (error) {
      this.onFailure(Date.now() - startTime);
      throw error;
    }
  }

  private shouldAttemptReset(): boolean {
    return this.nextRetryTime ? new Date() >= this.nextRetryTime : false;
  }

  private onSuccess(responseTime: number): void {
    this.recordResponseTime(responseTime);
    this.successfulRequests++;
    this.failureCount = 0;

    if (this.state === CircuitState.HALF_OPEN) {
      this.successCount++;
      if (this.successCount >= this.config.successThreshold) {
        this.state = CircuitState.CLOSED;
        this.successCount = 0;
        logger.info(`CircuitBreaker '${this.name}' CLOSED after successful recovery`);
      }
    }
  }

  private onFailure(responseTime: number): void {
    this.recordResponseTime(responseTime);
    this.failedRequests++;
    this.failureCount++;
    this.lastFailureTime = new Date();

    if (this.state === CircuitState.HALF_OPEN) {
      this.state = CircuitState.OPEN;
      this.nextRetryTime = new Date(Date.now() + this.config.timeout);
      this.successCount = 0;
      logger.warn(`CircuitBreaker '${this.name}' OPEN after failure in HALF_OPEN`);
    } else if (this.failureCount >= this.config.failureThreshold) {
      this.state = CircuitState.OPEN;
      this.nextRetryTime = new Date(Date.now() + this.config.timeout);
      logger.warn(`CircuitBreaker '${this.name}' OPEN after ${this.failureCount} failures`);
    }
  }

  private recordResponseTime(time: number): void {
    this.responseTimes.push(time);
    if (this.responseTimes.length > this.maxResponseTimesSamples) {
      this.responseTimes.shift();
    }
  }

  public getState(): CircuitState {
    return this.state;
  }

  public getMetrics(): CircuitBreakerMetrics {
    const avgResponseTime =
      this.responseTimes.length > 0
        ? this.responseTimes.reduce((a, b) => a + b, 0) / this.responseTimes.length
        : 0;

    return {
      totalRequests: this.totalRequests,
      successfulRequests: this.successfulRequests,
      failedRequests: this.failedRequests,
      lastFailureTime: this.lastFailureTime,
      averageResponseTime: Math.round(avgResponseTime),
      state: this.state,
    };
  }

  public reset(): void {
    this.state = CircuitState.CLOSED;
    this.failureCount = 0;
    this.successCount = 0;
    this.nextRetryTime = undefined;
    logger.info(`CircuitBreaker '${this.name}' manually reset`);
  }

  public forceOpen(): void {
    this.state = CircuitState.OPEN;
    this.nextRetryTime = new Date(Date.now() + this.config.timeout);
    logger.warn(`CircuitBreaker '${this.name}' manually opened`);
  }
}

class CircuitBreakerRegistry {
  private static instance: CircuitBreakerRegistry;
  private breakers: Map<string, CircuitBreaker> = new Map();

  private constructor() {}

  public static getInstance(): CircuitBreakerRegistry {
    if (!CircuitBreakerRegistry.instance) {
      CircuitBreakerRegistry.instance = new CircuitBreakerRegistry();
    }
    return CircuitBreakerRegistry.instance;
  }

  public register(name: string, config: CircuitBreakerConfig): CircuitBreaker {
    if (this.breakers.has(name)) {
      return this.breakers.get(name)!;
    }

    const breaker = new CircuitBreaker(name, config);
    this.breakers.set(name, breaker);
    return breaker;
  }

  public get(name: string): CircuitBreaker | undefined {
    return this.breakers.get(name);
  }

  public getAll(): Map<string, CircuitBreaker> {
    return this.breakers;
  }

  public getAllMetrics(): Record<string, CircuitBreakerMetrics> {
    const metrics: Record<string, CircuitBreakerMetrics> = {};
    this.breakers.forEach((breaker, name) => {
      metrics[name] = breaker.getMetrics();
    });
    return metrics;
  }

  public resetAll(): void {
    this.breakers.forEach((breaker) => breaker.reset());
  }
}

export const circuitBreakerRegistry = CircuitBreakerRegistry.getInstance();

export const mongoDBBreaker = circuitBreakerRegistry.register('mongodb', {
  failureThreshold: 5,
  successThreshold: 2,
  timeout: 30000,
});

export const redisBreaker = circuitBreakerRegistry.register('redis', {
  failureThreshold: 3,
  successThreshold: 2,
  timeout: 10000,
});

export const rabbitmqBreaker = circuitBreakerRegistry.register('rabbitmq', {
  failureThreshold: 3,
  successThreshold: 2,
  timeout: 15000,
});

export const externalAPIBreaker = circuitBreakerRegistry.register('external-api', {
  failureThreshold: 5,
  successThreshold: 3,
  timeout: 60000,
});

export default {
  CircuitBreaker,
  CircuitState,
  circuitBreakerRegistry,
  mongoDBBreaker,
  redisBreaker,
  rabbitmqBreaker,
  externalAPIBreaker,
};
