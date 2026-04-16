# Contract: Broker Event Schemas

This document defines every event that flows through the `IBroker` abstraction in Phase 1.
When you wire up `RabbitMQBroker`, each `eventType` maps to an exchange + routing key of
your choice. The payload shapes are fixed.

---

## IBroker Interface

```typescript
// packages/shared/src/broker/IBroker.ts

export interface BrokerEvent {
  eventType: string;       // one of the event types below
  correlationId: string;   // UUID v4 — same for all events in one order's lifecycle
  timestamp: string;       // ISO 8601
  payload: unknown;
}

export interface IBroker {
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  publish<T extends BrokerEvent>(event: T): Promise<void>;
  subscribe<T extends BrokerEvent>(
    eventType: string,
    handler: (event: T) => Promise<void>
  ): Promise<void>;
}
```

---

## Event Types

### `order.created`

**Published by**: Order Service (immediately on POST /orders)
**Consumed by**: *(future Notification Service)*

```typescript
{
  eventType: 'order.created',
  correlationId: string,
  timestamp: string,
  payload: {
    orderId:     string,   // UUID
    productId:   string,
    productName: string,
    quantity:    number,
    totalPrice:  number
  }
}
```

---

### `order.processing`

**Published by**: Order Service (after inventory reservation begins)
**Consumed by**: *(future Notification Service)*

```typescript
{
  eventType: 'order.processing',
  correlationId: string,
  timestamp: string,
  payload: {
    orderId: string
  }
}
```

---

### `payment.completed`

**Published by**: Order Service (payment simulation success)
**Consumed by**: Order Service (self-subscribe — updates own status)

```typescript
{
  eventType: 'payment.completed',
  correlationId: string,
  timestamp: string,
  payload: {
    orderId:     string,
    amountPaid:  number
  }
}
```

---

### `payment.failed`

**Published by**: Order Service (payment simulation failure)
**Consumed by**: Order Service (self-subscribe — updates own status, releases inventory)

```typescript
{
  eventType: 'payment.failed',
  correlationId: string,
  timestamp: string,
  payload: {
    orderId: string,
    reason:  string   // e.g. "Payment declined"
  }
}
```

---

### `order.confirmed`

**Published by**: Order Service (after payment.completed processed)
**Consumed by**: *(future Notification Service)*

```typescript
{
  eventType: 'order.confirmed',
  correlationId: string,
  timestamp: string,
  payload: {
    orderId: string
  }
}
```

---

### `order.failed`

**Published by**: Order Service (after payment.failed processed)
**Consumed by**: *(future Notification Service)*

```typescript
{
  eventType: 'order.failed',
  correlationId: string,
  timestamp: string,
  payload: {
    orderId:       string,
    failureReason: string
  }
}
```

---

## Event Flow Diagram

```
Order Service                  IBroker
     │                            │
     │── order.created ──────────▶│ (future Notification Service subscribes here)
     │── order.processing ────────▶│ (future Notification Service subscribes here)
     │                            │
     │   [simulate payment]       │
     │                            │
     │── payment.completed ───────▶│
     │◀─ payment.completed ───────│ (self-subscribe: update status → confirmed)
     │── order.confirmed ─────────▶│ (future Notification Service subscribes here)
     │                            │
     │   OR on failure:           │
     │── payment.failed ──────────▶│
     │◀─ payment.failed ──────────│ (self-subscribe: update status → failed, release inventory)
     │── order.failed ────────────▶│ (future Notification Service subscribes here)
```

---

## InMemoryBroker (Test Stub)

For unit and integration tests, implement `IBroker` with an in-process event emitter.
No broker infrastructure required. Services should accept `IBroker` via constructor
injection so the stub can be swapped in tests.

```typescript
// packages/shared/src/broker/InMemoryBroker.ts
import { EventEmitter } from 'events';

export class InMemoryBroker implements IBroker {
  private emitter = new EventEmitter();

  async connect() {}
  async disconnect() {}

  async publish<T extends BrokerEvent>(event: T) {
    this.emitter.emit(event.eventType, event);
  }

  async subscribe<T extends BrokerEvent>(
    eventType: string,
    handler: (event: T) => Promise<void>
  ) {
    this.emitter.on(eventType, handler);
  }
}
```
