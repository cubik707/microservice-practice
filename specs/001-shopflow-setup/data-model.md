# Data Model: ShopFlow Phase 1 — Core Order Pipeline

## Storage Assignment

| Service | Store | Rationale |
|---------|-------|-----------|
| Product Service | MongoDB | Document store suits flexible catalog schemas; products may have varying attributes |
| Order Service | PostgreSQL | Relational store with ACID transactions for order lifecycle state machine |

---

## Entities

### Product (MongoDB — Product Service)

```
Product {
  _id          : ObjectId       [PK, auto-generated]
  name         : String         [required, max 200 chars]
  description  : String         [optional]
  price        : Number         [required, min 0, decimal(2)]
  stock        : Number         [required, integer, min 0]
  createdAt    : Date           [auto]
  updatedAt    : Date           [auto]
}
```

**Validation rules**:
- `price` must be ≥ 0
- `stock` must be a non-negative integer
- `name` must be non-empty

**Relationships**: None. Products are standalone in Phase 1.

---

### Order (PostgreSQL — Order Service)

```
Order {
  id            : UUID          [PK, auto-generated]
  productId     : String        [required — references Product._id by value, no FK]
  productName   : String        [snapshot at time of order — avoids cross-service join]
  quantity      : Integer       [required, min 1]
  unitPrice     : Decimal(10,2) [snapshot at time of order]
  totalPrice    : Decimal(10,2) [computed: quantity × unitPrice]
  status        : Enum          [pending | processing | confirmed | failed]
  correlationId : UUID          [required, unique — propagated to all events]
  failureReason : String        [nullable — populated on failed status]
  createdAt     : Timestamp     [auto]
  updatedAt     : Timestamp     [auto]
}
```

**Validation rules**:
- `quantity` must be ≥ 1
- `status` follows the state machine below
- `correlationId` is generated at order creation and never changes

**State machine**:
```
          place order
[none] ──────────────▶ pending
                          │
                     publish event
                          │
                          ▼
                      processing
                     ╱          ╲
          payment ok              payment fail
                ╱                          ╲
           confirmed                      failed
```

**Note on productId**: Stored as a plain string (MongoDB ObjectId string). No foreign key
constraint — cross-service referential integrity is intentionally avoided per
constitution §II (Service Independence). Product name and price are snapshotted to avoid
cross-service queries at read time.

---

### OrderEvent (Broker — not persisted, but typed)

All events published via `IBroker.publish()` conform to this shape:

```
BrokerEvent {
  eventType     : String    [see Event Types below]
  correlationId : UUID      [same value for all events in one order's lifecycle]
  timestamp     : String    [ISO 8601]
  payload       : Object    [event-specific — see broker-events contract]
}
```

**Event types in Phase 1**:

| Event Type | Published By | Consumed By |
|---|---|---|
| `order.created` | Order Service | *(future Notification Service)* |
| `order.processing` | Order Service | *(future Notification Service)* |
| `payment.completed` | Order Service (simulated) | Order Service (self-subscribe to update status) |
| `payment.failed` | Order Service (simulated) | Order Service (self-subscribe to update status + release inventory) |
| `order.confirmed` | Order Service | *(future Notification Service)* |
| `order.failed` | Order Service | *(future Notification Service)* |

---

## Seed Data

Product Service is pre-seeded on startup with the following products (configurable via
environment variable `SEED_ON_START=true`):

| Name | Price | Stock |
|------|-------|-------|
| Laptop Pro 15 | 1299.99 | 50 |
| Wireless Headphones | 89.99 | 200 |
| USB-C Hub | 34.99 | 500 |
| Mechanical Keyboard | 149.99 | 75 |
| Webcam HD | 59.99 | 120 |
