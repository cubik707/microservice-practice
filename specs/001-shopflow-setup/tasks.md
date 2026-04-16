---
description: "Task list for ShopFlow Phase 1 — Core Order Pipeline"
---

# Tasks: ShopFlow Phase 1 — Core Order Pipeline

**Input**: Design documents from `/specs/001-shopflow-setup/`
**Prerequisites**: plan.md ✅ · spec.md ✅ · data-model.md ✅ · contracts/ ✅ · research.md ✅

**Tests**: Not generated — constitution §III marks tests as preferred but not blocking.
Wire `InMemoryBroker` (defined in `contracts/broker-events.md`) into services for manual
testing during development.

**Organization**: Tasks are grouped by user story to enable independent implementation.

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: Can run in parallel (different files, no shared dependencies)
- **[Story]**: User story this task belongs to (US1 = Browse Catalog P2, US2 = Place Order P1)
- All file paths are relative to repo root

---

## Phase 1: Setup

**Purpose**: Monorepo scaffold and per-service bootstrapping.

- [x] T001 Initialize npm workspaces root — create `package.json` (workspaces: `["packages/*"]`) and `tsconfig.base.json` (strict TypeScript, path aliases for `@shopflow/shared`) in repo root
- [x] T002 [P] Initialize `packages/shared` — create `package.json` (name: `@shopflow/shared`, main: `src/index.ts`) and `tsconfig.json` extending `../../tsconfig.base.json`
- [x] T003 [P] Scaffold `packages/order-service` as a NestJS application — create `package.json` (referencing `@shopflow/shared: "*"`), `tsconfig.json`, `src/main.ts` (HTTP on port 3001), `src/app.module.ts` (empty shell)
- [x] T004 [P] Scaffold `packages/product-service` as a NestJS application — create `package.json`, `tsconfig.json`, `src/main.ts` (HTTP on port 3002), `src/app.module.ts` (empty shell)

**Checkpoint**: `npm install` from root resolves all workspaces without errors.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared broker abstraction and utilities — required by Order Service before any story can be implemented.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [x] T005 Define `IBroker` interface and `BrokerEvent` base type in `packages/shared/src/broker/IBroker.ts` — see interface signature in `contracts/broker-events.md`
- [x] T006 Implement `InMemoryBroker` test stub in `packages/shared/src/broker/InMemoryBroker.ts` — EventEmitter-backed, implements IBroker, zero infrastructure required (see stub in `contracts/broker-events.md`)
- [x] T007 [P] Define typed order event interfaces in `packages/shared/src/events/order.events.ts` — one exported interface per event type (`OrderCreatedEvent`, `PaymentCompletedEvent`, etc.) matching payloads in `contracts/broker-events.md`
- [x] T008 [P] Implement `generateCorrelationId()` in `packages/shared/src/utils/correlation.ts` — returns a UUID v4 string; use the `uuid` package
- [x] T009 Create barrel exports in `packages/shared/src/index.ts` — re-export IBroker, InMemoryBroker, all event types, and generateCorrelationId

**Checkpoint**: `packages/shared` compiles without errors; IBroker and InMemoryBroker are importable from `@shopflow/shared`.

---

## Phase 3: User Story 2 — Place an Order (Priority: P1) 🎯 MVP

**Goal**: Order Service accepts a POST /orders request, publishes events through IBroker,
simulates payment asynchronously, updates order status, and exposes GET /orders/:id.

**Independent Test**: Start Order Service with InMemoryBroker injected. POST /orders with
a valid productId and quantity → receive 201 with order ID and "processing" status in < 1s
→ poll GET /orders/:id → status transitions to "confirmed" or "failed" within ~1s.

### Implementation for User Story 2

- [x] T010 [US2] Add TypeORM + pg to `packages/order-service/package.json` and configure `TypeOrmModule.forRoot()` with PostgreSQL connection in `packages/order-service/src/app.module.ts` (use `DATABASE_URL` env var, `synchronize: true` for dev)
- [x] T011 [US2] Create `Order` TypeORM entity in `packages/order-service/src/orders/order.entity.ts` — fields: id (UUID PK), productId, productName, quantity, unitPrice, totalPrice, status (enum: pending|processing|confirmed|failed), correlationId (unique), failureReason (nullable), createdAt, updatedAt — see `data-model.md`
- [x] T012 [P] [US2] Create `CreateOrderDto` in `packages/order-service/src/orders/dto/create-order.dto.ts` — fields: productId (string, IsNotEmpty), quantity (number, IsInt, Min(1)); add class-validator decorators
- [x] T013 [P] [US2] Create `OrderResponseDto` in `packages/order-service/src/orders/dto/order-response.dto.ts` — maps Order entity to the response shape defined in `contracts/rest-orders.md`
- [x] T014 [US2] Implement `OrdersService` in `packages/order-service/src/orders/orders.service.ts` — method `createOrder(dto)`: generate correlationId via `generateCorrelationId()`, save Order with status "processing", publish `order.created` and `order.processing` events via injected IBroker; method `findById(id)`: return order or throw NotFoundException
- [x] T015 [US2] Implement `PaymentSimulationService` in `packages/order-service/src/payment/payment-simulation.service.ts` — `simulatePayment(orderId, correlationId, amount)`: wait `PAYMENT_SIMULATION_DELAY_MS` ms (default 500), then publish `payment.completed` (80% success rate) or `payment.failed` via IBroker based on `PAYMENT_SIMULATION_SUCCESS_RATE` env var
- [x] T016 [US2] Add IBroker self-subscriptions to `OrdersService` in `packages/order-service/src/orders/orders.service.ts` — on `payment.completed`: update order status to "confirmed", publish `order.confirmed`; on `payment.failed`: update order status to "failed", set failureReason, publish `order.failed`; trigger `PaymentSimulationService.simulatePayment()` after saving new order
- [x] T017 [US2] Implement `OrdersController` in `packages/order-service/src/orders/orders.controller.ts` — `POST /orders` calls `OrdersService.createOrder()` and returns 201 with `OrderResponseDto`; `GET /orders/:id` returns current order state — see `contracts/rest-orders.md`
- [x] T018 [P] [US2] Implement `HealthController` in `packages/order-service/src/health/health.controller.ts` — `GET /health` returns `{ status: 'ok' }`
- [x] T019 [US2] Create `OrdersModule` in `packages/order-service/src/orders/orders.module.ts` — declare OrdersController, provide OrdersService and PaymentSimulationService; import TypeOrmModule.forFeature([Order]); provide IBroker using a factory or value provider (InMemoryBroker for now, swappable later)
- [x] T020 [US2] Finalize `AppModule` in `packages/order-service/src/app.module.ts` and `main.ts` — register TypeOrmModule, OrdersModule, LoggerModule (nestjs-pino), HealthController; enable global ValidationPipe in main.ts

**Checkpoint**: Order Service starts, `GET /health` returns 200, POST /orders returns 201 within 1s, GET /orders/:id reflects final status after ~500ms.

---

## Phase 4: User Story 1 — Browse Product Catalog (Priority: P2)

**Goal**: Product Service exposes GET /products and GET /products/:id backed by MongoDB,
seeded with test data on startup.

**Independent Test**: Start Product Service with `SEED_ON_START=true`. `GET /products`
returns a non-empty array of products with id, name, description, price, stock.
`GET /products/<valid-id>` returns that product. `GET /products/<invalid-id>` returns 404.

### Implementation for User Story 1

- [x] T021 [US1] Add Mongoose to `packages/product-service/package.json` and configure `MongooseModule.forRoot()` with MongoDB connection in `packages/product-service/src/app.module.ts` (use `MONGODB_URI` env var)
- [x] T022 [US1] Create `Product` Mongoose schema and document type in `packages/product-service/src/products/product.schema.ts` — fields: name (String, required, maxlength 200), description (String), price (Number, required, min 0), stock (Number, required, integer, min 0), timestamps: true — see `data-model.md`
- [x] T023 [P] [US1] Create `ProductDto` in `packages/product-service/src/products/dto/product.dto.ts` — response shape matching `contracts/rest-products.md` (id, name, description, price, stock)
- [x] T024 [US1] Implement `ProductsService` in `packages/product-service/src/products/products.service.ts` — `findAll()`: return all products; `findById(id)`: return product or throw NotFoundException; `seed()`: insert 5 products from `data-model.md` seed data if collection is empty (called on module init when `SEED_ON_START=true`)
- [x] T025 [US1] Implement `ProductsController` in `packages/product-service/src/products/products.controller.ts` — `GET /products` returns array of ProductDto; `GET /products/:id` returns single ProductDto or 404 — see `contracts/rest-products.md`
- [x] T026 [P] [US1] Implement `HealthController` in `packages/product-service/src/health/health.controller.ts` — `GET /health` returns `{ status: 'ok' }`
- [x] T027 [US1] Create `ProductsModule` and finalize `AppModule` in `packages/product-service/src/products/products.module.ts` and `packages/product-service/src/app.module.ts` — wire MongooseModule.forFeature, ProductsService, ProductsController, HealthController, LoggerModule (nestjs-pino); enable global ValidationPipe in `packages/product-service/src/main.ts`

**Checkpoint**: Both stories independently functional. GET /products returns seeded data. POST /orders → GET /orders/:id cycle completes end-to-end.

---

## Phase 5: Polish & Cross-Cutting Concerns

**Purpose**: Observability and validation improvements that span both services.

- [x] T028 [P] Add `X-Correlation-ID` response header middleware in `packages/order-service/src/main.ts` — on every response, set `X-Correlation-ID` header from the order's correlationId where available; add a simple NestJS middleware that reads the header from incoming requests and attaches it to request context
- [ ] T029 Run quickstart.md end-to-end smoke test — follow all steps in `specs/001-shopflow-setup/quickstart.md`: install, set env vars, start both services, health checks, list products, place order, poll order status to confirmed/failed

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately; T002, T003, T004 run in parallel
- **Foundational (Phase 2)**: Requires Phase 1 complete; T007 and T008 run in parallel after T005; T006 after T005
- **US2 Order Service (Phase 3)**: Requires Phase 2 complete; T012 and T013 run in parallel; T018 runs in parallel at any point
- **US1 Product Service (Phase 4)**: Requires Phase 1 complete only (no shared dependency); T023 and T026 run in parallel; can run concurrently with Phase 3 if desired
- **Polish (Phase 5)**: T028 and T029 after both story phases complete

### User Story Dependencies

- **US2 (P1 — Order Service)**: Depends on Foundational phase (needs IBroker + events from shared)
- **US1 (P2 — Product Service)**: Depends only on Setup phase (no shared package needed)
- **US1 and US2 can be worked on in parallel** once Phase 2 is complete for US2 and Phase 1 is complete for US1

### Within Each User Story

- Entity/schema before service
- Service before controller
- Module wiring last
- Parallel tasks marked [P] can run simultaneously

---

## Parallel Opportunities

### Phase 1 — Run together after T001

```
T002 (shared scaffold)
T003 (order-service scaffold)
T004 (product-service scaffold)
```

### Phase 2 — Run after T005

```
T006 (InMemoryBroker)
T007 (event types)
T008 (correlation util)
```

### Phase 3 — Run together after T011

```
T012 (CreateOrderDto)
T013 (OrderResponseDto)
T018 (HealthController)
```

### Phase 4 — Run together after T022

```
T023 (ProductDto)
T026 (HealthController)
```

---

## Implementation Strategy

### MVP First (US2 Only — Order Pipeline)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (IBroker + shared)
3. Complete Phase 3: US2 Order Service
4. **STOP and VALIDATE**: POST /orders → poll GET /orders/:id → status confirmed/failed
5. Order pipeline working end-to-end with InMemoryBroker

### Incremental Delivery

1. Setup + Foundational → shared package ready
2. US2 (Order Service) → test independently → **core pipeline working** ✅
3. US1 (Product Service) → test independently → product catalog serving
4. Polish → observability hardened

### Plugging in Your Broker

Once services are working with `InMemoryBroker`, swap in your `RabbitMQBroker`:
- Implement `IBroker` interface from `packages/shared/src/broker/IBroker.ts`
- Replace the `InMemoryBroker` provider in `OrdersModule` with your implementation
- Zero changes to `OrdersService`, `PaymentSimulationService`, or any business logic

---

## Notes

- [P] = different files, no dependencies — safe to run in parallel
- [US1]/[US2] maps task to its user story for traceability
- `InMemoryBroker` is the broker for all Phase 1 development; replace with `RabbitMQBroker` when ready
- Product Service has no dependency on `packages/shared` in Phase 1 — it is entirely self-contained
- Each service can be started and verified independently before integration
