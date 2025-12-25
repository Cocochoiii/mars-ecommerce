import { Server as HttpServer } from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import { redisClient } from '../config/redis';
import { verifyAccessToken } from '../middleware/auth';
import { logger } from '../utils/logger';
import config from '../config';

interface AuthenticatedSocket extends Socket {
  userId?: string;
  userRole?: string;
}

interface RoomInfo {
  type: 'user' | 'order' | 'admin' | 'vendor';
  id: string;
}

class SocketService {
  private static instance: SocketService;
  private io: SocketIOServer | null = null;
  private connectedUsers: Map<string, Set<string>> = new Map();

  private constructor() {}

  public static getInstance(): SocketService {
    if (!SocketService.instance) {
      SocketService.instance = new SocketService();
    }
    return SocketService.instance;
  }

  public initialize(httpServer: HttpServer): void {
    this.io = new SocketIOServer(httpServer, {
      cors: {
        origin: config.cors.origins,
        methods: ['GET', 'POST'],
        credentials: true,
      },
      transports: ['websocket', 'polling'],
      pingTimeout: 60000,
      pingInterval: 25000,
    });

    this.setupMiddleware();
    this.setupEventHandlers();
    this.setupRedisSubscription();

    logger.info('Socket.IO service initialized');
  }

  private setupMiddleware(): void {
    if (!this.io) return;

    this.io.use(async (socket: AuthenticatedSocket, next) => {
      try {
        const token = socket.handshake.auth.token || socket.handshake.query.token;

        if (token && typeof token === 'string') {
          try {
            const decoded = verifyAccessToken(token);
            socket.userId = decoded.userId;
            socket.userRole = decoded.role;
          } catch {
            logger.debug('Socket connected without valid authentication');
          }
        }

        next();
      } catch (error) {
        next(error as Error);
      }
    });
  }

  private setupEventHandlers(): void {
    if (!this.io) return;

    this.io.on('connection', (socket: AuthenticatedSocket) => {
      logger.info(`Socket connected: ${socket.id}`, {
        userId: socket.userId,
        role: socket.userRole,
      });

      if (socket.userId) {
        this.addUserConnection(socket.userId, socket.id);
        socket.join(`user:${socket.userId}`);

        if (socket.userRole === 'admin') {
          socket.join('admin');
        } else if (socket.userRole === 'vendor') {
          socket.join('vendor');
        }
      }

      socket.on('join:order', (orderId: string) => {
        if (socket.userId) {
          socket.join(`order:${orderId}`);
          logger.debug(`User ${socket.userId} joined order room: ${orderId}`);
        }
      });

      socket.on('leave:order', (orderId: string) => {
        socket.leave(`order:${orderId}`);
        logger.debug(`Socket ${socket.id} left order room: ${orderId}`);
      });

      socket.on('join:product', (productId: string) => {
        socket.join(`product:${productId}`);
      });

      socket.on('leave:product', (productId: string) => {
        socket.leave(`product:${productId}`);
      });

      socket.on('disconnect', (reason) => {
        logger.info(`Socket disconnected: ${socket.id}`, { reason });
        if (socket.userId) {
          this.removeUserConnection(socket.userId, socket.id);
        }
      });

      socket.on('error', (error) => {
        logger.error(`Socket error: ${socket.id}`, error);
      });
    });
  }

  private setupRedisSubscription(): void {
    const channels = ['socket:broadcast', 'socket:user', 'socket:room'];

    channels.forEach((channel) => {
      redisClient.subscribe(channel, (message) => {
        try {
          const data = JSON.parse(message);
          this.handleRedisMessage(channel, data);
        } catch (error) {
          logger.error('Error handling Redis message:', error);
        }
      });
    });
  }

  private handleRedisMessage(channel: string, data: { event: string; payload: unknown; target?: string }): void {
    if (!this.io) return;

    switch (channel) {
      case 'socket:broadcast':
        this.io.emit(data.event, data.payload);
        break;
      case 'socket:user':
        if (data.target) {
          this.io.to(`user:${data.target}`).emit(data.event, data.payload);
        }
        break;
      case 'socket:room':
        if (data.target) {
          this.io.to(data.target).emit(data.event, data.payload);
        }
        break;
    }
  }

  private addUserConnection(userId: string, socketId: string): void {
    if (!this.connectedUsers.has(userId)) {
      this.connectedUsers.set(userId, new Set());
    }
    this.connectedUsers.get(userId)!.add(socketId);
  }

  private removeUserConnection(userId: string, socketId: string): void {
    const connections = this.connectedUsers.get(userId);
    if (connections) {
      connections.delete(socketId);
      if (connections.size === 0) {
        this.connectedUsers.delete(userId);
      }
    }
  }

  public emit(event: string, data: unknown): void {
    if (this.io) {
      this.io.emit(event, data);
    }
  }

  public emitToUser(userId: string, event: string, data: unknown): void {
    if (this.io) {
      this.io.to(`user:${userId}`).emit(event, data);
    }
  }

  public emitToRoom(room: string, event: string, data: unknown): void {
    if (this.io) {
      this.io.to(room).emit(event, data);
    }
  }

  public emitToAdmins(event: string, data: unknown): void {
    if (this.io) {
      this.io.to('admin').emit(event, data);
    }
  }

  public emitToVendors(event: string, data: unknown): void {
    if (this.io) {
      this.io.to('vendor').emit(event, data);
    }
  }

  public async broadcastViaRedis(event: string, payload: unknown): Promise<void> {
    await redisClient.publish('socket:broadcast', JSON.stringify({ event, payload }));
  }

  public async emitToUserViaRedis(userId: string, event: string, payload: unknown): Promise<void> {
    await redisClient.publish('socket:user', JSON.stringify({ event, payload, target: userId }));
  }

  public async emitToRoomViaRedis(room: string, event: string, payload: unknown): Promise<void> {
    await redisClient.publish('socket:room', JSON.stringify({ event, payload, target: room }));
  }

  public isUserOnline(userId: string): boolean {
    return this.connectedUsers.has(userId);
  }

  public getOnlineUserCount(): number {
    return this.connectedUsers.size;
  }

  public getConnectedSocketCount(): number {
    let count = 0;
    this.connectedUsers.forEach((sockets) => {
      count += sockets.size;
    });
    return count;
  }

  public close(): void {
    if (this.io) {
      this.io.close();
      this.io = null;
      logger.info('Socket.IO server closed');
    }
  }
}

export const socketService = SocketService.getInstance();
export default socketService;
