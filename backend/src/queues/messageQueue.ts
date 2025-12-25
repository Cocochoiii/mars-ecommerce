import amqp, { Connection, Channel, ConsumeMessage } from 'amqplib';
import config from '../config';
import { logger } from '../utils/logger';

export interface QueueMessage<T = unknown> {
  type: string;
  payload: T;
  timestamp: Date;
  correlationId: string;
  retryCount?: number;
  maxRetries?: number;
}

export type MessageHandler<T = unknown> = (message: QueueMessage<T>) => Promise<void>;

class MessageQueue {
  private static instance: MessageQueue;
  private connection: Connection | null = null;
  private channel: Channel | null = null;
  private connected: boolean = false;
  private reconnectAttempts: number = 0;
  private maxReconnectAttempts: number = 10;
  private reconnectDelay: number = 5000;
  private handlers: Map<string, MessageHandler[]> = new Map();

  private constructor() {}

  public static getInstance(): MessageQueue {
    if (!MessageQueue.instance) {
      MessageQueue.instance = new MessageQueue();
    }
    return MessageQueue.instance;
  }

  public async connect(): Promise<void> {
    try {
      this.connection = await amqp.connect(config.rabbitmq.url);
      this.channel = await this.connection.createChannel();
      this.connected = true;
      this.reconnectAttempts = 0;

      this.connection.on('error', (error) => {
        logger.error('RabbitMQ connection error:', error);
        this.connected = false;
        this.handleReconnect();
      });

      this.connection.on('close', () => {
        logger.warn('RabbitMQ connection closed');
        this.connected = false;
        this.handleReconnect();
      });

      await this.channel.prefetch(10);
      logger.info('RabbitMQ connected successfully');
    } catch (error) {
      logger.error('Failed to connect to RabbitMQ:', error);
      this.connected = false;
      throw error;
    }
  }

  private async handleReconnect(): Promise<void> {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      logger.error('Max reconnection attempts reached for RabbitMQ');
      return;
    }

    this.reconnectAttempts++;
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);

    logger.info(`Attempting RabbitMQ reconnection in ${delay}ms (attempt ${this.reconnectAttempts})`);

    setTimeout(async () => {
      try {
        await this.connect();
        await this.resubscribeHandlers();
      } catch (error) {
        logger.error('RabbitMQ reconnection failed:', error);
      }
    }, delay);
  }

  private async resubscribeHandlers(): Promise<void> {
    for (const [queue, handlers] of this.handlers.entries()) {
      for (const handler of handlers) {
        await this.consume(queue, handler);
      }
    }
    logger.info('Resubscribed to all queues');
  }

  public async createQueue(queueName: string, options: amqp.Options.AssertQueue = {}): Promise<void> {
    if (!this.channel) {
      throw new Error('Channel not initialized');
    }

    await this.channel.assertQueue(queueName, {
      durable: true,
      ...options,
    });

    const dlqName = `${queueName}.dlq`;
    await this.channel.assertQueue(dlqName, { durable: true });

    logger.debug(`Queue created: ${queueName}`);
  }

  public async publish<T>(queueName: string, message: Omit<QueueMessage<T>, 'timestamp' | 'correlationId'>): Promise<void> {
    if (!this.channel || !this.connected) {
      logger.warn('RabbitMQ not connected, message not published');
      return;
    }

    const fullMessage: QueueMessage<T> = {
      ...message,
      timestamp: new Date(),
      correlationId: `msg_${Date.now()}_${Math.random().toString(36).slice(2)}`,
      retryCount: 0,
      maxRetries: message.maxRetries || 3,
    };

    try {
      await this.createQueue(queueName);
      this.channel.sendToQueue(queueName, Buffer.from(JSON.stringify(fullMessage)), {
        persistent: true,
        contentType: 'application/json',
        correlationId: fullMessage.correlationId,
        timestamp: Date.now(),
      });

      logger.debug(`Message published to ${queueName}:`, { type: fullMessage.type });
    } catch (error) {
      logger.error(`Failed to publish message to ${queueName}:`, error);
      throw error;
    }
  }

  public async consume<T>(queueName: string, handler: MessageHandler<T>): Promise<void> {
    if (!this.channel) {
      throw new Error('Channel not initialized');
    }

    await this.createQueue(queueName);

    if (!this.handlers.has(queueName)) {
      this.handlers.set(queueName, []);
    }
    this.handlers.get(queueName)!.push(handler as MessageHandler);

    await this.channel.consume(
      queueName,
      async (msg: ConsumeMessage | null) => {
        if (!msg) return;

        try {
          const message: QueueMessage<T> = JSON.parse(msg.content.toString());
          await handler(message);
          this.channel?.ack(msg);
          logger.debug(`Message processed from ${queueName}:`, { type: message.type });
        } catch (error) {
          logger.error(`Error processing message from ${queueName}:`, error);
          await this.handleFailedMessage(queueName, msg);
        }
      },
      { noAck: false }
    );

    logger.info(`Consumer registered for queue: ${queueName}`);
  }

  private async handleFailedMessage(queueName: string, msg: ConsumeMessage): Promise<void> {
    try {
      const message: QueueMessage = JSON.parse(msg.content.toString());
      const retryCount = (message.retryCount || 0) + 1;
      const maxRetries = message.maxRetries || 3;

      if (retryCount <= maxRetries) {
        message.retryCount = retryCount;
        await this.publish(queueName, message);
        logger.warn(`Message requeued (attempt ${retryCount}/${maxRetries}):`, { type: message.type });
      } else {
        const dlqName = `${queueName}.dlq`;
        this.channel?.sendToQueue(dlqName, Buffer.from(JSON.stringify(message)), { persistent: true });
        logger.error(`Message moved to DLQ after ${maxRetries} retries:`, { type: message.type });
      }

      this.channel?.ack(msg);
    } catch (error) {
      logger.error('Failed to handle failed message:', error);
      this.channel?.nack(msg, false, false);
    }
  }

  public async disconnect(): Promise<void> {
    try {
      if (this.channel) {
        await this.channel.close();
        this.channel = null;
      }
      if (this.connection) {
        await this.connection.close();
        this.connection = null;
      }
      this.connected = false;
      logger.info('RabbitMQ disconnected');
    } catch (error) {
      logger.error('Error disconnecting from RabbitMQ:', error);
    }
  }

  public async close(): Promise<void> {
    return this.disconnect();
  }

  public isConnected(): boolean {
    return this.connected;
  }
}

export const messageQueue = MessageQueue.getInstance();

export const QUEUES = {
  ORDER_PROCESSING: 'order.processing',
  EMAIL_NOTIFICATIONS: 'email.notifications',
  INVENTORY_UPDATES: 'inventory.updates',
  ANALYTICS_EVENTS: 'analytics.events',
  PAYMENT_PROCESSING: 'payment.processing',
};

export const initializeQueues = async (): Promise<void> => {
  for (const queue of Object.values(QUEUES)) {
    await messageQueue.createQueue(queue);
  }
  logger.info('All queues initialized');
};

export default messageQueue;
