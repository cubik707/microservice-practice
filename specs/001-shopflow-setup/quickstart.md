# Quickstart: ShopFlow Phase 1

## Prerequisites

- Node.js 20 LTS
- npm 10+
- PostgreSQL instance (Order Service)
- MongoDB instance (Product Service)
- A running message broker with your `IBroker` implementation wired up

---

## Install

```bash
# From repo root
npm install
```

This installs all workspace dependencies and links `packages/shared` into each service.

---

## Environment Variables

Each service reads from a `.env` file in its package directory.

**packages/order-service/.env**
```env
PORT=3001
DATABASE_URL=postgresql://user:password@localhost:5432/shopflow_orders
PAYMENT_SIMULATION_DELAY_MS=500
PAYMENT_SIMULATION_SUCCESS_RATE=0.8
```

**packages/product-service/.env**
```env
PORT=3002
MONGODB_URI=mongodb://localhost:27017/shopflow_products
SEED_ON_START=true
```

> **Broker connection**: Each service receives an `IBroker` instance through NestJS
> dependency injection. Wire your `RabbitMQBroker` (or other implementation) in each
> service's `AppModule` as the provider for the `IBroker` token.

---

## Run Services

Each service runs independently:

```bash
# Order Service
cd packages/order-service && npm run start:dev

# Product Service
cd packages/product-service && npm run start:dev
```

Or from root using npm workspaces:

```bash
npm run dev --workspace=packages/order-service
npm run dev --workspace=packages/product-service
```

---

## Verify It Works

### 1. Check service health

```bash
curl http://localhost:3001/health   # Order Service
curl http://localhost:3002/health   # Product Service
```

All should return `{"status":"ok"}`.

### 2. Browse products

```bash
curl http://localhost:3002/products
```

### 3. Place an order

```bash
curl -X POST http://localhost:3001/orders \
  -H "Content-Type: application/json" \
  -d '{"productId": "<id-from-step-2>", "quantity": 1}'
```

Copy the `id` from the response.

### 4. Check order status

```bash
curl http://localhost:3001/orders/<id-from-step-3>
```

Poll this a couple of times — status will transition from `processing` → `confirmed`
(or `failed`) as the async pipeline runs.

---

## Run Tests

```bash
# All packages
npm test --workspaces

# Single service
npm test --workspace=packages/order-service
```

Tests use `InMemoryBroker` — no broker infrastructure required.
