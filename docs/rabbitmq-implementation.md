# RabbitMQ Implementation Plan

## What already exists

- `IBroker` interface in `packages/shared/src/broker/IBroker.ts` — defines `connect`, `disconnect`, `publish`, `subscribe`
- `InMemoryBroker` in `packages/shared/src/broker/InMemoryBroker.ts` — in-process stub using EventEmitter, to be replaced
- Event types in `packages/shared/src/events/order.events.ts` — `OrderCreatedEvent`, `PaymentCompletedEvent`, etc.
- Both services already inject `IBroker` via `BROKER_TOKEN` and use publish/subscribe — no changes needed there

---

## Step 1 — Install amqplib

```bash
npm install amqplib --workspace=@shopflow/shared
npm install @types/amqplib --workspace=@shopflow/shared --save-dev
```

---

## Step 2 — Create RabbitMQBroker

Create `packages/shared/src/broker/RabbitMQBroker.ts` implementing `IBroker`.

Key things to implement:

### connect()
- Open a connection to RabbitMQ using the URL from constructor
- Create a channel
- Declare a **topic exchange** named `shopflow` (durable)

### publish()
- Publish the event as JSON to the `shopflow` exchange
- Use `event.eventType` as the **routing key** (e.g. `order.created`)
- Mark messages as **persistent** so they survive broker restarts

### subscribe()
- Declare a **durable queue** named after the event type (e.g. `order.created`)
- **Bind** the queue to the `shopflow` exchange with the event type as routing key
- Start consuming messages from the queue
- Call the handler with the parsed event
- **Ack** the message on success, **nack** on failure

### disconnect()
- Close channel and connection

---

## Step 3 — Export RabbitMQBroker from shared

In `packages/shared/src/broker/index.ts` add:

```ts
export { RabbitMQBroker } from './RabbitMQBroker';
```

Then rebuild shared:

```bash
npm run build --workspace=@shopflow/shared
```

---

## Step 4 — Register RabbitMQBroker in order-service

In `packages/order-service/src/orders/orders.module.ts`, replace the `InMemoryBroker` provider with `RabbitMQBroker`:

```ts
{
  provide: BROKER_TOKEN,
  useFactory: () => new RabbitMQBroker(process.env.RABBITMQ_URL!),
}
```

---

## Step 5 — Add RABBITMQ_URL to service .env files

In `packages/order-service/.env`:
```
RABBITMQ_URL=amqp://shopflow:shopflow@localhost:5672
```

In `packages/product-service/.env` (when product-service starts subscribing to events):
```
RABBITMQ_URL=amqp://shopflow:shopflow@localhost:5672
```

Also add to both `.env.example` files:
```
RABBITMQ_URL=
```

---

## RabbitMQ concepts practiced

| Concept | Where |
|---|---|
| Topic exchange | Declared in `connect()` |
| Routing keys | `event.eventType` used as routing key in `publish()` and queue binding |
| Durable queues | Queues survive RabbitMQ restarts |
| Persistent messages | Messages survive RabbitMQ restarts |
| Ack / Nack | Confirm or reject message processing in `subscribe()` |
| Management UI | `http://localhost:15672` — observe exchanges, queues, and message flow |
