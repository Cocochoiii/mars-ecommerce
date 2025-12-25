import { logger } from '../utils/logger';

export type EventType =
  | 'user.registered'
  | 'user.logged_in'
  | 'user.updated'
  | 'user.deleted'
  | 'user.password_changed'
  | 'user.password_reset_requested'
  | 'user.email_verified'
  | 'product.created'
  | 'product.updated'
  | 'product.deleted'
  | 'product.viewed'
  | 'product.low_stock'
  | 'product.out_of_stock'
  | 'product.review_added'
  | 'order.created'
  | 'order.confirmed'
  | 'order.processing'
  | 'order.shipped'
  | 'order.delivered'
  | 'order.cancelled'
  | 'order.refunded'
  | 'order.tracking_updated'
  | 'cart.item_added'
  | 'cart.item_removed'
  | 'cart.updated'
  | 'cart.cleared'
  | 'payment.initiated'
  | 'payment.completed'
  | 'payment.failed'
  | 'payment.refunded'
  | 'inventory.updated'
  | 'inventory.low_stock_alert'
  | 'notification.email'
  | 'notification.sms'
  | 'notification.push'
  | string;

export interface IEvent<T = unknown> {
  type: EventType;
  payload: T;
  timestamp: Date;
  source: string;
  correlationId?: string;
  metadata?: Record<string, unknown>;
}

export type EventHandler<T = unknown> = (event: IEvent<T>) => void | Promise<void>;

export interface IObserver<T = unknown> {
  id: string;
  eventTypes: EventType[];
  handler: EventHandler<T>;
  priority: number;
  isAsync: boolean;
}

class EventEmitter {
  private static instance: EventEmitter;
  private observers: Map<EventType, IObserver[]> = new Map();
  private allObservers: IObserver[] = [];
  private eventHistory: IEvent[] = [];
  private maxHistorySize: number = 1000;

  private constructor() {}

  public static getInstance(): EventEmitter {
    if (!EventEmitter.instance) {
      EventEmitter.instance = new EventEmitter();
    }
    return EventEmitter.instance;
  }

  public subscribe<T = unknown>(
    eventTypes: EventType | EventType[],
    handler: EventHandler<T>,
    options: { id?: string; priority?: number; isAsync?: boolean } = {}
  ): string {
    const types = Array.isArray(eventTypes) ? eventTypes : [eventTypes];
    const observerId = options.id || `observer_${Date.now()}_${Math.random().toString(36).slice(2)}`;

    const observer: IObserver<T> = {
      id: observerId,
      eventTypes: types,
      handler: handler as EventHandler,
      priority: options.priority || 0,
      isAsync: options.isAsync ?? true,
    };

    types.forEach((type) => {
      if (!this.observers.has(type)) {
        this.observers.set(type, []);
      }
      const observers = this.observers.get(type)!;
      observers.push(observer as IObserver);
      observers.sort((a, b) => b.priority - a.priority);
    });

    this.allObservers.push(observer as IObserver);
    logger.debug(`Observer ${observerId} subscribed to events: ${types.join(', ')}`);

    return observerId;
  }

  public unsubscribe(observerId: string): boolean {
    let removed = false;

    this.observers.forEach((observers, type) => {
      const index = observers.findIndex((o) => o.id === observerId);
      if (index > -1) {
        observers.splice(index, 1);
        removed = true;
      }
    });

    const allIndex = this.allObservers.findIndex((o) => o.id === observerId);
    if (allIndex > -1) {
      this.allObservers.splice(allIndex, 1);
    }

    if (removed) {
      logger.debug(`Observer ${observerId} unsubscribed`);
    }

    return removed;
  }

  public emit<T>(type: EventType, payload: T, source: string = 'system'): void {
    const event: IEvent<T> = {
      type,
      payload,
      timestamp: new Date(),
      source,
      correlationId: `evt_${Date.now()}_${Math.random().toString(36).slice(2)}`,
    };

    this.addToHistory(event as IEvent);
    const observers = this.observers.get(type) || [];

    logger.debug(`Event emitted: ${type}`, { source, observerCount: observers.length });

    observers.forEach((observer) => {
      try {
        if (observer.isAsync) {
          Promise.resolve(observer.handler(event as IEvent)).catch((error) => {
            logger.error(`Async observer ${observer.id} error for event ${type}:`, error);
          });
        } else {
          observer.handler(event as IEvent);
        }
      } catch (error) {
        logger.error(`Observer ${observer.id} error for event ${type}:`, error);
      }
    });
  }

  public async notifyAsync<T>(
    eventOrType: IEvent<T> | EventType | string,
    payload?: T,
    source: string = 'system'
  ): Promise<void> {
    let event: IEvent<T>;

    if (typeof eventOrType === 'string') {
      event = {
        type: eventOrType as EventType,
        payload: payload as T,
        timestamp: new Date(),
        source,
        correlationId: `evt_${Date.now()}_${Math.random().toString(36).slice(2)}`,
      };
    } else {
      event = eventOrType as IEvent<T>;
    }

    this.addToHistory(event as IEvent);
    const observers = this.observers.get(event.type) || [];

    logger.debug(`Async event: ${event.type}`, { source: event.source, observerCount: observers.length });

    const promises = observers.map(async (observer) => {
      try {
        await observer.handler(event as IEvent);
      } catch (error) {
        logger.error(`Observer ${observer.id} error for event ${event.type}:`, error);
      }
    });

    await Promise.all(promises);
  }

  private addToHistory(event: IEvent): void {
    this.eventHistory.push(event);
    if (this.eventHistory.length > this.maxHistorySize) {
      this.eventHistory.shift();
    }
  }

  public getHistory(type?: EventType, limit: number = 100): IEvent[] {
    let history = type
      ? this.eventHistory.filter((e) => e.type === type)
      : this.eventHistory;

    return history.slice(-limit);
  }

  public clearHistory(): void {
    this.eventHistory = [];
  }

  public getObserverCount(type?: EventType): number {
    if (type) {
      return this.observers.get(type)?.length || 0;
    }
    return this.allObservers.length;
  }

  public getRegisteredEvents(): EventType[] {
    return Array.from(this.observers.keys());
  }
}

export const eventEmitter = EventEmitter.getInstance();

export const initializeObservers = (): void => {
  eventEmitter.subscribe(
    'user.registered',
    async (event) => {
      logger.info('New user registered:', { userId: (event.payload as { id?: string })?.id });
    },
    { id: 'user-registration-handler', priority: 10 }
  );

  eventEmitter.subscribe(
    'order.created',
    async (event) => {
      logger.info('New order created:', { orderId: (event.payload as { id?: string })?.id });
    },
    { id: 'order-created-handler', priority: 10 }
  );

  eventEmitter.subscribe(
    ['product.low_stock', 'product.out_of_stock'],
    async (event) => {
      logger.warn('Stock alert:', { type: event.type, product: event.payload });
    },
    { id: 'stock-alert-handler', priority: 5 }
  );

  logger.info('Event observers initialized');
};

export default {
  eventEmitter,
  initializeObservers,
};
