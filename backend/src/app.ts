import express, { Request, Response, NextFunction } from 'express';
import { createServer } from 'http';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@apollo/server/express4';
import { ApolloServerPluginDrainHttpServer } from '@apollo/server/plugin/drainHttpServer';
import { makeExecutableSchema } from '@graphql-tools/schema';

import config from './config';
import { connectDatabase, disconnectDatabase } from './config/database';
import { redisClient } from './config/redis';
import { typeDefs, resolvers } from './graphql';
import { authenticate, AuthRequest } from './middleware/auth';
import { graphqlLimiter } from './middleware/rateLimiter';
import { createDataLoaders, DataLoaders } from './services/DataLoaderService';
import { healthMonitor, HealthStatus } from './services/HealthMonitor';
import { socketService } from './events/socketService';
import { messageQueue, initializeQueues } from './queues/messageQueue';
import { initializeObservers } from './patterns/Observer';
import { errorHandler, notFoundHandler } from './utils/errors';
import { logger, stream } from './utils/logger';
import { IUser } from './models/User';
import { v4 as uuidv4 } from 'uuid';

interface GraphQLContext {
  user?: IUser;
  loaders: DataLoaders;
  sessionId: string;
}

async function startServer(): Promise<void> {
  const app = express();
  const httpServer = createServer(app);

  // Security middleware
  app.use(
    helmet({
      contentSecurityPolicy: config.env === 'production' ? undefined : false,
      crossOriginEmbedderPolicy: false,
    })
  );

  // CORS
  app.use(
    cors({
      origin: config.cors.origins,
      credentials: config.cors.credentials,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Session-ID'],
    })
  );

  // Compression
  app.use(compression());

  // Body parsing
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));
  app.use(cookieParser());

  // Request logging
  app.use(morgan('combined', { stream }));

  // Request ID middleware
  app.use((req: Request, _res: Response, next: NextFunction) => {
    (req as AuthRequest & { requestId: string }).requestId = uuidv4();
    next();
  });

  // Health check timing middleware
  app.use((req: Request, res: Response, next: NextFunction) => {
    const start = Date.now();
    res.on('finish', () => {
      const duration = Date.now() - start;
      const isError = res.statusCode >= 400;
      healthMonitor.recordRequest(duration, isError);
    });
    next();
  });

  // Health endpoints
  app.get('/health', async (_req: Request, res: Response) => {
    try {
      const health = await healthMonitor.checkHealth();
      const statusCode = health.status === HealthStatus.HEALTHY ? 200 : 
                        health.status === HealthStatus.DEGRADED ? 200 : 503;
      res.status(statusCode).json(health);
    } catch (error) {
      res.status(503).json({ status: 'error', message: (error as Error).message });
    }
  });

  app.get('/health/live', async (_req: Request, res: Response) => {
    const liveness = await healthMonitor.checkLiveness();
    res.json(liveness);
  });

  app.get('/health/ready', async (_req: Request, res: Response) => {
    const readiness = await healthMonitor.checkReadiness();
    res.status(readiness.ready ? 200 : 503).json(readiness);
  });

  // Connect to databases
  await connectDatabase();
  logger.info('MongoDB connected');

  // Initialize Redis (optional - continue if fails)
  try {
    await redisClient.ping();
    logger.info('Redis connected');
  } catch (error) {
    logger.warn('Redis connection failed, continuing without cache:', (error as Error).message);
  }

  // Initialize RabbitMQ (optional - continue if fails)
  try {
    await messageQueue.connect();
    await initializeQueues();
    logger.info('RabbitMQ connected');
  } catch (error) {
    logger.warn('RabbitMQ connection failed, continuing without queues:', (error as Error).message);
  }

  // Initialize event observers
  initializeObservers();

  // Initialize Socket.IO
  socketService.initialize(httpServer);
  logger.info('Socket.IO initialized');

  // Create GraphQL schema
  const schema = makeExecutableSchema({ typeDefs, resolvers });

  // Create Apollo Server
  const apolloServer = new ApolloServer<GraphQLContext>({
    schema,
    plugins: [
      ApolloServerPluginDrainHttpServer({ httpServer }),
      {
        async requestDidStart() {
          const startTime = Date.now();
          return {
            async willSendResponse(requestContext) {
              const duration = Date.now() - startTime;
              logger.debug('GraphQL request completed', {
                operationName: requestContext.request.operationName,
                duration: `${duration}ms`,
              });
            },
            async didEncounterErrors(requestContext) {
              for (const error of requestContext.errors) {
                logger.error('GraphQL error:', {
                  message: error.message,
                  path: error.path,
                  extensions: error.extensions,
                });
              }
            },
          };
        },
      },
    ],
    formatError: (formattedError) => {
      logger.error('GraphQL formatted error:', formattedError);

      if (config.env === 'production') {
        return {
          message: formattedError.message,
          extensions: {
            code: formattedError.extensions?.code || 'INTERNAL_SERVER_ERROR',
          },
        };
      }

      return formattedError;
    },
    introspection: config.env !== 'production',
  });

  await apolloServer.start();
  logger.info('Apollo Server started');

  // GraphQL endpoint with authentication
  app.use(
    '/graphql',
    graphqlLimiter,
    expressMiddleware(apolloServer, {
      context: async ({ req }): Promise<GraphQLContext> => {
        let user: IUser | undefined;
        
        // Try to authenticate
        const authHeader = req.headers.authorization;
        if (authHeader?.startsWith('Bearer ')) {
          try {
            const mockRes = { status: () => ({ json: () => {} }) } as unknown as Response;
            const mockNext = () => {};
            await authenticate(req as AuthRequest, mockRes, mockNext);
            user = (req as AuthRequest).user;
          } catch {
            // Authentication failed, continue as guest
          }
        }

        // Get or create session ID
        const sessionId = (req.headers['x-session-id'] as string) || 
                         req.cookies?.sessionId || 
                         uuidv4();

        return {
          user,
          loaders: createDataLoaders(),
          sessionId,
        };
      },
    })
  );

  // API routes placeholder
  app.get('/api', (_req: Request, res: Response) => {
    res.json({
      name: 'E-Commerce Platform API',
      version: '1.0.0',
      graphql: '/graphql',
      health: '/health',
    });
  });

  // 404 handler
  app.use(notFoundHandler);

  // Error handler
  app.use(errorHandler);

  // Start health monitoring
  healthMonitor.startMonitoring(30000);

  // Graceful shutdown handler
  const gracefulShutdown = async (signal: string): Promise<void> => {
    logger.info(`${signal} received. Starting graceful shutdown...`);

    healthMonitor.stopMonitoring();

    // Stop accepting new connections
    httpServer.close(() => {
      logger.info('HTTP server closed');
    });

    // Close Socket.IO
    socketService.close();

    // Close database connections
    try {
      await disconnectDatabase();
      logger.info('MongoDB disconnected');
    } catch (error) {
      logger.error('Error disconnecting MongoDB:', error);
    }

    // Close Redis
    try {
      await redisClient.quit();
      logger.info('Redis disconnected');
    } catch (error) {
      logger.error('Error disconnecting Redis:', error);
    }

    // Close RabbitMQ
    try {
      await messageQueue.close();
      logger.info('RabbitMQ disconnected');
    } catch (error) {
      logger.error('Error disconnecting RabbitMQ:', error);
    }

    // Stop Apollo Server
    await apolloServer.stop();
    logger.info('Apollo Server stopped');

    logger.info('Graceful shutdown completed');
    process.exit(0);
  };

  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));

  // Handle uncaught exceptions
  process.on('uncaughtException', (error: Error) => {
    logger.error('Uncaught Exception:', error);
    gracefulShutdown('UNCAUGHT_EXCEPTION');
  });

  process.on('unhandledRejection', (reason: unknown) => {
    logger.error('Unhandled Rejection:', reason);
  });

  // Start server
  httpServer.listen(config.port, () => {
    logger.info(`🚀 Server running on http://localhost:${config.port}`);
    logger.info(`📊 GraphQL endpoint: http://localhost:${config.port}/graphql`);
    logger.info(`❤️  Health check: http://localhost:${config.port}/health`);
    logger.info(`🔌 WebSocket enabled`);
    logger.info(`📝 Environment: ${config.env}`);
  });
}

// Start the server
startServer().catch((error) => {
  logger.error('Failed to start server:', error);
  process.exit(1);
});

export default startServer;
