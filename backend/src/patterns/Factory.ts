import { logger } from '../utils/logger';

export interface IEntity {
  id?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IEntityFactory<T extends IEntity, CreateDTO, UpdateDTO> {
  create(data: CreateDTO): Promise<T>;
  update(id: string, data: UpdateDTO): Promise<T | null>;
  delete(id: string): Promise<boolean>;
  findById(id: string): Promise<T | null>;
  findAll(filter?: Record<string, unknown>): Promise<T[]>;
}

export abstract class BaseFactory<T extends IEntity, CreateDTO, UpdateDTO>
  implements IEntityFactory<T, CreateDTO, UpdateDTO>
{
  protected abstract entityName: string;

  abstract create(data: CreateDTO): Promise<T>;
  abstract update(id: string, data: UpdateDTO): Promise<T | null>;
  abstract delete(id: string): Promise<boolean>;
  abstract findById(id: string): Promise<T | null>;
  abstract findAll(filter?: Record<string, unknown>): Promise<T[]>;

  protected logOperation(operation: string, data?: unknown): void {
    logger.debug(`${this.entityName} Factory: ${operation}`, data);
  }

  protected handleError(operation: string, error: unknown): never {
    logger.error(`${this.entityName} Factory Error in ${operation}:`, error);
    throw error;
  }
}

type FactoryConstructor<T> = new (...args: unknown[]) => T;

class FactoryRegistry {
  private static instance: FactoryRegistry;
  private factories: Map<string, unknown> = new Map();

  private constructor() {}

  public static getInstance(): FactoryRegistry {
    if (!FactoryRegistry.instance) {
      FactoryRegistry.instance = new FactoryRegistry();
    }
    return FactoryRegistry.instance;
  }

  public register<T>(name: string, factory: T): void {
    this.factories.set(name, factory);
    logger.debug(`Factory registered: ${name}`);
  }

  public get<T>(name: string): T {
    const factory = this.factories.get(name);
    if (!factory) {
      throw new Error(`Factory not found: ${name}`);
    }
    return factory as T;
  }

  public has(name: string): boolean {
    return this.factories.has(name);
  }

  public remove(name: string): boolean {
    return this.factories.delete(name);
  }

  public clear(): void {
    this.factories.clear();
  }

  public getAll(): string[] {
    return Array.from(this.factories.keys());
  }
}

export const factoryRegistry = FactoryRegistry.getInstance();

export function RegisterFactory(name: string) {
  return function <T extends FactoryConstructor<unknown>>(constructor: T): T {
    const instance = new constructor();
    factoryRegistry.register(name, instance);
    return constructor;
  };
}

export default {
  BaseFactory,
  factoryRegistry,
  RegisterFactory,
};
