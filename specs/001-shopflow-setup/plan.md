# Implementation Plan: ShopFlow Phase 1 — Core Order Pipeline

**Branch**: `001-shopflow-setup` | **Date**: 2026-04-16 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `/specs/001-shopflow-setup/spec.md`

## Summary

ShopFlow Phase 1 delivers two NestJS microservices (Order, Product) and a shared package
in an npm workspaces monorepo. Services communicate via the `IBroker` abstraction interface
defined in `packages/shared`. RabbitMQ wiring, Kubernetes manifests, docker-compose,
GraphQL on Product Service, and WebSocket notifications are all out of scope — the
implementer sets those up independently. The plan covers base service functionality up to
the `IBroker` interface boundary.

## Technical Context

**Language/Version**: Node.js 20 LTS, TypeScript 5.x
**Primary Dependencies**:
- `packages/shared`: TypeScript, zod
- `packages/order-service`: NestJS, TypeORM, pg, class-validator, class-transformer, pino, nestjs-pino
- `packages/product-service`: NestJS, Mongoose, pino, nestjs-pino
**Storage**: PostgreSQL (Order Service), MongoDB (Product Service)
**Testing**: Jest (NestJS default), Supertest, InMemoryBroker stub
**Target Platform**: Node.js 20 on Linux, container-ready
**Project Type**: npm workspaces monorepo of microservices
**Performance Goals**: Order acknowledgement < 1s (SC-001)
**Constraints**: IBroker is the only allowed inter-service channel; no shared DB schemas
**Scale/Scope**: 2 services + 1 shared package; stretch 100 orders/sec with auto-scaling (SC-005)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Pre-design | Post-design |
|-----------|-----------|------------|
| I. Broker Abstraction | ✅ IBroker in shared; no concrete broker in service code | ✅ InMemoryBroker for tests; RabbitMQBroker injected by user |
| II. Service Independence | ✅ Separate DBs; no cross-service DB queries | ✅ Product data snapshotted on order (name, price) — no runtime joins |
| III. Test-Preferred | ✅ Jest + Supertest; InMemoryBroker stub | ✅ Critical paths covered: event handlers, REST contracts |
| IV. Observability | ✅ /health on each service; pino JSON logs; correlationId on all events | ✅ correlationId generated at order creation, propagated to all events |
| V. Simplicity (YAGNI) | ✅ No auth, no Payment Service, no K8s, no GraphQL, no WebSockets in scope | ✅ Payment simulated inline in Order Service; Product Service is plain REST |

**All gates pass.** No complexity violations to justify.

## Project Structure

### Documentation (this feature)

```text
specs/001-shopflow-setup/
├── plan.md              # This file
├── research.md          # Phase 0 — key decisions and rationale
├── data-model.md        # Phase 1 — entities, schemas, state machine
├── quickstart.md        # Phase 1 — local dev guide
├── contracts/
│   ├── rest-orders.md       # Order Service REST API
│   ├── rest-products.md     # Product Service REST API
│   └── broker-events.md     # IBroker event shapes + InMemoryBroker stub
└── tasks.md             # Phase 2 output (/speckit.tasks — not yet created)
```

### Source Code (repository root)

```text
packages/
├── shared/
│   ├── src/
│   │   ├── broker/
│   │   │   ├── IBroker.ts           # IBroker interface + BrokerEvent type
│   │   │   ├── InMemoryBroker.ts    # Test stub implementation
│   │   │   └── index.ts
│   │   ├── events/
│   │   │   ├── order.events.ts      # Typed event definitions (all 6 event types)
│   │   │   └── index.ts
│   │   └── utils/
│   │       ├── correlation.ts       # generateCorrelationId() → UUID v4
│   │       └── index.ts
│   ├── package.json
│   └── tsconfig.json
│
├── order-service/                   # NestJS · REST · PostgreSQL · port 3001
│   ├── src/
│   │   ├── orders/
│   │   │   ├── orders.controller.ts   # POST /orders, GET /orders/:id
│   │   │   ├── orders.service.ts      # business logic + broker publish
│   │   │   ├── orders.module.ts
│   │   │   ├── order.entity.ts        # TypeORM entity
│   │   │   └── dto/
│   │   │       ├── create-order.dto.ts
│   │   │       └── order-response.dto.ts
│   │   ├── payment/
│   │   │   └── payment-simulation.service.ts   # async delay + publish payment events
│   │   ├── health/
│   │   │   └── health.controller.ts   # GET /health
│   │   ├── app.module.ts
│   │   └── main.ts
│   ├── test/
│   │   └── orders.e2e-spec.ts
│   ├── package.json
│   └── tsconfig.json
│
├── product-service/                 # NestJS · REST · MongoDB · port 3002
│   ├── src/
│   │   ├── products/
│   │   │   ├── products.controller.ts  # GET /products, GET /products/:id
│   │   │   ├── products.service.ts     # CRUD + seed
│   │   │   ├── products.module.ts
│   │   │   ├── product.schema.ts       # Mongoose schema
│   │   │   └── dto/
│   │   │       └── product.dto.ts
│   │   ├── health/
│   │   │   └── health.controller.ts
│   │   ├── app.module.ts
│   │   └── main.ts
│   ├── test/
│   │   └── products.e2e-spec.ts
│   ├── package.json
│   └── tsconfig.json
│
├── package.json          # npm workspaces root
└── tsconfig.base.json    # shared TS config
```

**Structure Decision**: npm workspaces monorepo with `packages/shared` as a local
dependency (`"@shopflow/shared": "*"` in each service's package.json). No build
orchestrator — three `npm run start:dev` commands, one per service. Services are
independently runnable and testable.
