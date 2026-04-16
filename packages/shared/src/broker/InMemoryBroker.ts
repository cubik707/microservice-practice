import { EventEmitter } from 'events';
import { IBroker, BrokerEvent } from './IBroker';

export class InMemoryBroker implements IBroker {
  private readonly emitter = new EventEmitter();

  async connect(): Promise<void> {}

  async disconnect(): Promise<void> {}

  async publish<T extends BrokerEvent>(event: T): Promise<void> {
    this.emitter.emit(event.eventType, event);
  }

  async subscribe<T extends BrokerEvent>(
    eventType: string,
    handler: (event: T) => Promise<void>,
  ): Promise<void> {
    this.emitter.on(eventType, handler);
  }
}
