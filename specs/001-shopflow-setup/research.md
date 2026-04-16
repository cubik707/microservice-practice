# Research: ShopFlow Phase 1 — Core Order Pipeline

## Monorepo Tooling

**Decision**: npm workspaces, no build orchestrator (Turborepo/Nx)
**Rationale**: Phase 1 has 3 packages with no complex build pipeline. npm workspaces handles
local package resolution (`"shared": "*"`) cleanly. Adding Turborepo would require justifying
incremental build caching before there is anything to cache — YAGNI.
**Alternatives considered**: Turborepo (rejected: premature), pnpm workspaces (rejected: adds
toolchain complexity without benefit at this scale).

---

## IBroker Interface Design

**Decision**: Event-centric interface with typed payloads; broker maps event types to
its own routing primitives internally.

```typescript
interface IBroker {
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  publish<T extends BrokerEvent>(event: T): Promise<void>;
  subscribe<T extends BrokerEvent>(
    eventType: string,
    handler: (event: T) => Promise<void>
  ): Promise<void>;
}

interface BrokerEvent {
  eventType: string;
  correlationId: string;
  timestamp: string;       // ISO 8601
  payload: unknown;
}
```

**Rationale**: Services deal only with event types and typed payloads. The RabbitMQ
implementer maps `eventType` to exchange + routing key in `RabbitMQBroker`. A Kafka
implementer maps it to a topic. Zero service changes needed to swap.
**Alternatives considered**: Direct `publish(exchange, routingKey, payload)` signature
(rejected: leaks RabbitMQ concepts into the interface; Kafka has no routing keys).

---

## Structured Logging

**Decision**: `pino` with `pino-pretty` for dev
**Rationale**: pino is the fastest Node.js JSON logger; NestJS integrates via
`nestjs-pino`. Zero config to get structured JSON with timestamp, level, and service name.
**Alternatives considered**: Winston (heavier, older API), console.log (not structured).

---

## Correlation ID Strategy

**Decision**: UUID v4, generated at order creation in Order Service. Propagated as
`correlationId` field on every `BrokerEvent` and as `X-Correlation-ID` HTTP header.
**Rationale**: Enables end-to-end tracing of a single order through all services and
events without a distributed tracing backend.
**Alternatives considered**: NanoID (less universal), trace-id from incoming request
(no incoming request for async stages).

---

## Payment Simulation

**Decision**: Inline async simulation inside Order Service — configurable delay (default
500ms) and success rate (default 80%), publishes `payment.completed` or `payment.failed`
event via IBroker.
**Rationale**: No Payment Service in Phase 1 scope (spec §Assumptions). A timer-based
simulation inside Order Service exercises the full broker event flow without adding a
separate deployable. Extracted into its own service in a future phase.
**Alternatives considered**: Separate PaymentService package (rejected: out of Phase 1
scope per user requirement), HTTP mock endpoint (rejected: bypasses broker pipeline).

---

## Testing Strategy

**Decision**: Jest (NestJS default) + Supertest for HTTP contract tests. IBroker mocked
with a simple `InMemoryBroker` stub in tests.
**Rationale**: Tests must not require a running broker. `InMemoryBroker` implements
`IBroker` using an in-process event emitter — same interface, zero infrastructure.
**Alternatives considered**: TestContainers with real RabbitMQ (rejected: overkill for
Phase 1; user sets up real broker separately), no tests (rejected: constitution §III).
