import mongoose from 'mongoose';
import { redisClient } from '../config/redis';
import { logger } from '../utils/logger';

export enum HealthStatus {
  HEALTHY = 'HEALTHY',
  DEGRADED = 'DEGRADED',
  UNHEALTHY = 'UNHEALTHY',
}

export interface ComponentHealth {
  name: string;
  status: HealthStatus;
  latency?: number;
  message?: string;
  lastCheck: Date;
}

export interface SystemMetrics {
  memory: {
    used: number;
    total: number;
    percentage: number;
  };
  uptime: number;
  requests: {
    total: number;
    rate: number;
  };
  errors: {
    total: number;
    rate: number;
  };
  responseTime: {
    average: number;
    p95: number;
    p99: number;
  };
}

export interface SystemHealth {
  status: HealthStatus;
  uptime: number;
  timestamp: Date;
  components: ComponentHealth[];
  metrics: SystemMetrics;
}

class HealthMonitor {
  private static instance: HealthMonitor;
  private startTime: Date;
  private requestCount: number = 0;
  private errorCount: number = 0;
  private responseTimes: number[] = [];
  private maxResponseTimes = 1000;
  private monitorInterval?: NodeJS.Timeout;

  private constructor() {
    this.startTime = new Date();
  }

  public static getInstance(): HealthMonitor {
    if (!HealthMonitor.instance) {
      HealthMonitor.instance = new HealthMonitor();
    }
    return HealthMonitor.instance;
  }

  public recordRequest(responseTime: number, isError: boolean = false): void {
    this.requestCount++;
    if (isError) this.errorCount++;

    this.responseTimes.push(responseTime);
    if (this.responseTimes.length > this.maxResponseTimes) {
      this.responseTimes.shift();
    }
  }

  public async checkHealth(): Promise<SystemHealth> {
    const components = await Promise.all([
      this.checkMongoDB(),
      this.checkRedis(),
      this.checkMemory(),
    ]);

    const overallStatus = this.calculateOverallStatus(components);
    const metrics = this.getMetrics();

    return {
      status: overallStatus,
      uptime: this.getUptime(),
      timestamp: new Date(),
      components,
      metrics,
    };
  }

  public async checkLiveness(): Promise<{ alive: boolean; uptime: number }> {
    return {
      alive: true,
      uptime: this.getUptime(),
    };
  }

  public async checkReadiness(): Promise<{ ready: boolean; components: ComponentHealth[] }> {
    const [mongodb, redis] = await Promise.all([this.checkMongoDB(), this.checkRedis()]);

    const components = [mongodb, redis];
    const ready = components.every((c) => c.status !== HealthStatus.UNHEALTHY);

    return { ready, components };
  }

  private async checkMongoDB(): Promise<ComponentHealth> {
    const start = Date.now();
    try {
      const state = mongoose.connection.readyState;
      const latency = Date.now() - start;

      if (state === 1) {
        return {
          name: 'MongoDB',
          status: HealthStatus.HEALTHY,
          latency,
          message: 'Connected',
          lastCheck: new Date(),
        };
      } else {
        return {
          name: 'MongoDB',
          status: HealthStatus.UNHEALTHY,
          latency,
          message: `Connection state: ${state}`,
          lastCheck: new Date(),
        };
      }
    } catch (error) {
      return {
        name: 'MongoDB',
        status: HealthStatus.UNHEALTHY,
        latency: Date.now() - start,
        message: (error as Error).message,
        lastCheck: new Date(),
      };
    }
  }

  private async checkRedis(): Promise<ComponentHealth> {
    const start = Date.now();
    try {
      await redisClient.ping();
      const latency = Date.now() - start;

      return {
        name: 'Redis',
        status: latency < 100 ? HealthStatus.HEALTHY : HealthStatus.DEGRADED,
        latency,
        message: 'Connected',
        lastCheck: new Date(),
      };
    } catch (error) {
      return {
        name: 'Redis',
        status: HealthStatus.UNHEALTHY,
        latency: Date.now() - start,
        message: (error as Error).message,
        lastCheck: new Date(),
      };
    }
  }

  private checkMemory(): ComponentHealth {
    const used = process.memoryUsage();
    const heapUsedMB = Math.round(used.heapUsed / 1024 / 1024);
    const heapTotalMB = Math.round(used.heapTotal / 1024 / 1024);
    const percentage = Math.round((used.heapUsed / used.heapTotal) * 100);

    let status = HealthStatus.HEALTHY;
    if (percentage > 90) {
      status = HealthStatus.UNHEALTHY;
    } else if (percentage > 75) {
      status = HealthStatus.DEGRADED;
    }

    return {
      name: 'Memory',
      status,
      message: `${heapUsedMB}MB / ${heapTotalMB}MB (${percentage}%)`,
      lastCheck: new Date(),
    };
  }

  private calculateOverallStatus(components: ComponentHealth[]): HealthStatus {
    const hasUnhealthy = components.some((c) => c.status === HealthStatus.UNHEALTHY);
    const hasDegraded = components.some((c) => c.status === HealthStatus.DEGRADED);

    if (hasUnhealthy) return HealthStatus.UNHEALTHY;
    if (hasDegraded) return HealthStatus.DEGRADED;
    return HealthStatus.HEALTHY;
  }

  private getMetrics(): SystemMetrics {
    const memUsage = process.memoryUsage();
    const uptimeSeconds = this.getUptime();

    const sortedTimes = [...this.responseTimes].sort((a, b) => a - b);
    const avg =
      sortedTimes.length > 0
        ? sortedTimes.reduce((a, b) => a + b, 0) / sortedTimes.length
        : 0;
    const p95 = sortedTimes[Math.floor(sortedTimes.length * 0.95)] || 0;
    const p99 = sortedTimes[Math.floor(sortedTimes.length * 0.99)] || 0;

    return {
      memory: {
        used: Math.round(memUsage.heapUsed / 1024 / 1024),
        total: Math.round(memUsage.heapTotal / 1024 / 1024),
        percentage: Math.round((memUsage.heapUsed / memUsage.heapTotal) * 100),
      },
      uptime: uptimeSeconds,
      requests: {
        total: this.requestCount,
        rate: uptimeSeconds > 0 ? Math.round((this.requestCount / uptimeSeconds) * 100) / 100 : 0,
      },
      errors: {
        total: this.errorCount,
        rate: this.requestCount > 0 ? Math.round((this.errorCount / this.requestCount) * 10000) / 100 : 0,
      },
      responseTime: {
        average: Math.round(avg),
        p95: Math.round(p95),
        p99: Math.round(p99),
      },
    };
  }

  private getUptime(): number {
    return Math.round((Date.now() - this.startTime.getTime()) / 1000);
  }

  public startMonitoring(intervalMs: number = 30000): void {
    if (this.monitorInterval) {
      clearInterval(this.monitorInterval);
    }

    this.monitorInterval = setInterval(async () => {
      try {
        const health = await this.checkHealth();
        if (health.status !== HealthStatus.HEALTHY) {
          logger.warn('System health degraded:', {
            status: health.status,
            components: health.components.filter((c) => c.status !== HealthStatus.HEALTHY),
          });
        }
      } catch (error) {
        logger.error('Health check failed:', error);
      }
    }, intervalMs);

    logger.info(`Health monitoring started (interval: ${intervalMs}ms)`);
  }

  public stopMonitoring(): void {
    if (this.monitorInterval) {
      clearInterval(this.monitorInterval);
      this.monitorInterval = undefined;
      logger.info('Health monitoring stopped');
    }
  }

  public resetMetrics(): void {
    this.requestCount = 0;
    this.errorCount = 0;
    this.responseTimes = [];
    this.startTime = new Date();
  }
}

export const healthMonitor = HealthMonitor.getInstance();
export default healthMonitor;
