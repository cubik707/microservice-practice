<!-- Sync Impact Report
Version change: (none) → 1.0.0
Added sections:
  - Core Principles (5): I. Broker Abstraction, II. Service Independence,
    III. Test-Preferred, IV. Observability, V. Simplicity
  - Tech Stack Constraints
  - Governance
Modified principles: N/A (initial version)
Removed sections: [SECTION_3_NAME] — user requested only Tech Stack Constraints as additional section
Templates checked:
  - .specify/templates/plan-template.md ✅ Constitution Check is dynamic — no update needed
  - .specify/templates/spec-template.md ✅ No constitution references — no update needed
  - .specify/templates/tasks-template.md ✅ TDD language is conditional ("if included") — aligns with Test-Preferred
Follow-up TODOs: None — all placeholders resolved
-->

# ShopFlow Constitution

## Core Principles

### I. Broker Abstraction
Every service communicates via the `IBroker` interface. Direct dependencies on RabbitMQ (or any
concrete broker) MUST NOT appear in service business logic. Swapping the broker MUST require
only a configuration change, with zero modifications to service code.
Rationale: future-proofing for Kafka, Redis Streams, or other brokers without service-level rewrites.

### II. Service Independence
Each service owns its own database schema. Cross-service data access MUST go through published
APIs or message events — never direct DB queries across service boundaries. No shared tables or schemas.
Rationale: enforces true microservice isolation and prevents tight coupling between services.

### III. Observability
Every service MUST expose a `/health` endpoint. All service logs MUST use structured JSON format.
Message broker events MUST include a correlation ID for end-to-end tracing across services.
Rationale: practicing production-grade patterns even in a learning context.

### IV. Simplicity (YAGNI)
No speculative abstractions. Implement only what the current requirement demands. Three similar
lines of code are preferable to a premature abstraction. Complexity MUST be justified by an actual,
present requirement — not a hypothetical future one.
Rationale: keeps the codebase clean and focused on the practice topic at hand.

## Tech Stack Constraints

- **Runtime**: Node.js with TypeScript mandatory across all services.
- **Frameworks**: NestJS and Express only. Assignment per service is fixed and MUST NOT be changed:
  - API Gateway → Express
  - Auth Service → Express
  - Inventory Service → Express
  - Payment Service → Express
  - Order Service → NestJS
  - Product Service → NestJS (`@nestjs/graphql` for GraphQL)
  - Notification Service → NestJS (`@nestjs/websockets` for WebSockets)
- **Message Broker**: RabbitMQ (primary). All broker access MUST go through the `IBroker` abstraction
  located in `packages/shared/broker/`. Services MUST NOT import RabbitMQ client libraries directly.
- **Monorepo**: npm workspaces. Shared code lives in `packages/shared/`.
- **Orchestration**: Kubernetes for deployment. Local development via `docker-compose`.
- **Communication**: REST (default), GraphQL (Product Service only), WebSockets (Notification Service only).

## Governance

This constitution supersedes all other project documentation on matters of architecture and principle.
Amendments may be made freely — increment the version using semantic versioning and update `LAST_AMENDED_DATE`.
No formal approval process is required. Significant deviations from a principle MUST be documented
in the relevant commit message or PR description.

- **MAJOR**: Removing or redefining a principle in a backward-incompatible way.
- **MINOR**: Adding a new principle or materially expanding guidance.
- **PATCH**: Clarifications, wording fixes, non-semantic refinements.

**Version**: 1.0.0 | **Ratified**: 2026-04-16 | **Last Amended**: 2026-04-16
