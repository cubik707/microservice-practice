export const BROKER_TOKEN = 'IBroker';

export interface BrokerEvent {
  eventType: string;
  correlationId: string;
  timestamp: string;
  payload: unknown;
}

export interface IBroker {
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  publish<T extends BrokerEvent>(event: T): Promise<void>;
  subscribe<T extends BrokerEvent>(
    eventType: string,
    handler: (event: T) => Promise<void>,
  ): Promise<void>;
}
