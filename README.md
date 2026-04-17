# ShopFlow

A microservices-based order processing system built with Node.js 20, TypeScript 5, and NestJS. ShopFlow demonstrates an event-driven architecture where services communicate exclusively through a message broker abstraction — no direct inter-service calls.

## Architecture

```
┌─────────────────┐        ┌─────────────────┐
│  Product Service│        │  Order Service  │
│  (port 3002)    │        │  (port 3001)    │
│                 │        │                 │
│  MongoDB        │        │  PostgreSQL      │
└─────────────────┘        └─────────────────┘
         │                          │
         └──────────┬───────────────┘
                    │
             ┌──────▼──────┐
             │  IBroker    │
             │  (shared)   │
             └─────────────┘
```

**Services:**
- **product-service** — manages the product catalog (MongoDB); read-only in Phase 1
- **order-service** — handles order placement and lifecycle (PostgreSQL); drives the async pipeline
- **shared** — broker abstraction (`IBroker`), domain events, and utilities shared across services

**Order lifecycle:** `pending` → `processing` → `confirmed` / `failed`

All state transitions flow through the message broker. Swapping broker implementations (e.g. in-memory → RabbitMQ) requires only a configuration change.

## Prerequisites

- Node.js 20 LTS
- npm 10+
- Docker & Docker Compose (for databases)

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Start databases

```bash
docker compose up -d
```

This starts:
- PostgreSQL on `localhost:5433` (mapped from container port 5432)
- MongoDB on `localhost:27017`

### 3. Configure environment

Create `.env` files for each service:

**`packages/order-service/.env`**
```env
PORT=3001
DATABASE_URL=postgresql://shopflow:shopflow@localhost:5433/shopflow_orders
PAYMENT_SIMULATION_DELAY_MS=500
PAYMENT_SIMULATION_SUCCESS_RATE=0.8
```

**`packages/product-service/.env`**
```env
PORT=3002
MONGODB_URI=mongodb://localhost:27017/shopflow_products
SEED_ON_START=true
```

### 4. Build shared package

```bash
npm run build --workspace=packages/shared
```

### 5. Run services

```bash
# In separate terminals
cd packages/order-service && npm run start:dev
cd packages/product-service && npm run start:dev
```

## API

### Health checks

```bash
curl http://localhost:3001/health   # Order Service
curl http://localhost:3002/health   # Product Service
```

### Browse products

```bash
curl http://localhost:3002/products
```

### Place an order

```bash
curl -X POST http://localhost:3001/orders \
  -H "Content-Type: application/json" \
  -d '{"productId": "<id>", "quantity": 1}'
```

### Check order status

```bash
curl http://localhost:3001/orders/<order-id>
```

Poll a few times — status transitions from `processing` → `confirmed` (or `failed`) asynchronously.

## Development

```bash
# Run all tests
npm test --workspaces

# Run tests for a single service
npm test --workspace=packages/order-service

# Build all packages
npm run build
```

Tests use `InMemoryBroker` — no broker infrastructure required.

## Project Structure

```
packages/
  order-service/     # NestJS service, PostgreSQL + TypeORM
  product-service/   # NestJS service, MongoDB + Mongoose
  shared/            # IBroker interface, domain events, utilities
specs/
  001-shopflow-setup/  # Feature spec, plan, contracts, data model
docker-compose.yml     # PostgreSQL + MongoDB for local development
```
