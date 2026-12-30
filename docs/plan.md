# EShop plan

Event-driven shop on Kafka (trainee test task). Correctness under duplicates, delays and crashes beats feature count. Only decisions Mark approved are listed; open ones are at the end.

## Layout (pnpm workspaces)

- `backend/<service>`: NestJS: gateway, orders, inventory, payments, notifications, monitoring
- `frontend/storefront`, `frontend/console`: Next.js, two separate apps
- `shared/`: one package `@eshop/shared`, a folder and an import path per topic (Mark's choice, as in his Table project)
  - `shared/src/contracts`: event envelope + Zod event schemas
  - `shared/src/<name TBD>`: Kafka wrapper
- `docker/`: Compose, Prometheus and Loki configs

## Decisions

- **Tooling:** pnpm, Turborepo, Biome. Compose runs containers; Turborepo runs dev/build/test/lint.
- **Service code:** NestJS modules; saga rules are pure functions in `*.domain.ts` (no Nest, Kafka or DB imports).
- **Boundaries:** Kafka is the only channel between services for order logic. One PostgreSQL database per service, no shared tables.
- **DB:** Prisma + Prisma Migrate. Stock changes via raw SQL: `UPDATE ... WHERE stock >= qty`, row locks via `$queryRaw`.
- **Kafka:** thin own `KafkaModule` over `@confluentinc/kafka-javascript` (Mark's choice, 2026-12-29): manual offset commit after success only, retries with growing backoff, DLQ.
- **Idempotency keys (mandatory):** `POST /orders` takes an `Idempotency-Key` header; the same key returns the same order. Payment is protected by a unique `paymentId` created by `orders`, so one order is never charged twice.
- **Validation:** Zod for events and frontend forms, class-validator for backend HTTP DTOs.
- **Frontend:** TanStack Query/Table, SCSS (no Tailwind), React Hook Form, Recharts, SSE for live updates.
- **Logs/metrics:** nestjs-pino + AsyncLocalStorage; `/health` and `/metrics` everywhere. Prometheus + Loki, no Grafana: `frontend/console` shows the data through `monitoring` (PromQL, LogQL, Kafka admin).

## Frontend and backend

No calls in stage 1; they start with the storefront (stage 5).

- Browser to backend: HTTP only. The frontend never touches Kafka or a database.
- `console` talks only to `gateway` too, which passes `/ops` to `monitoring`.
- `storefront` talks only to `gateway`: requests over HTTP, live updates over SSE.
- Order flow: POST to `gateway`, quick "accepted" response, services work through Kafka, status changes come back over SSE.
- After a lost SSE connection the client reconnects and gets the current state.
- `frontend/*` never imports `backend/*`. Shared types come from `@eshop/shared/contracts`, the only shared path the frontend may import.

## Events

Envelope: `id, type, version, occurredAt, correlationId, causationId, payload`. One Zod schema per type+version. All start at v1; one event later gets v2 to demo and test migration. Unknown version goes to DLQ. Message key: `orderId`, except `products.events` (`productId`). Event topics are kept without a time limit, so read copies can be rebuilt.

| Topic | Events |
|---|---|
| orders.events | OrderCreated, OrderConfirmed, OrderCancelled |
| inventory.events | StockReserved, StockReservationFailed, StockReleased |
| payments.commands | PaymentRequested |
| payments.events | PaymentSucceeded, PaymentFailed |
| orders.commands | CreateOrder |
| products.events | ProductChanged |
| notifications.events | EmailSent (stage 6) |
| DLQ | messages that could not be processed |

Happy path: OrderCreated, StockReserved, PaymentRequested, PaymentSucceeded, OrderConfirmed.

## Outbox

`shared/src/kafka/outbox` (Mark moved it from the services on 2026-12-30; the table stays in each service): `outbox.service.ts` writes, `outbox.publisher.ts` sends. One DB transaction writes the order and the outbox row (`sentAt` empty). The publisher polls in row order, publishes to Kafka, THEN sets `sentAt`. A crash in between causes a duplicate, which idempotent consumers drop by unique `eventId`.

## Parallel Claude threads

Mark will run a frontend thread and a backend thread at the same time.

- **When:** from stage 1, by Mark's decision. Stage 1 split is in [stage-1.md](stage-1.md). Feature work starts once the HTTP/SSE contract for the screen is agreed.
- **Ownership:** frontend thread edits `frontend/**`; backend thread edits `backend/**` and `docker/**`.
- **Shared files** (`shared/**`, root configs, lockfile, `CLAUDE.md`, `docs/plan.md`): one thread changes them at a time, in a separate small commit merged first. The other thread then updates its branch.
- **Contract first:** HTTP endpoints, SSE messages and error shapes are written down and approved by Mark before either side codes. Frontend works against mocks of that contract until the backend is ready.
- **Contract change:** the thread that needs it stops, asks Mark, updates the contract, then messages the other thread.
- **Git:** no worktrees (Mark's decision). All threads share one folder, so one thread edits at a time and nobody switches branches while another is working. Merge small and often.
- **Status:** each thread keeps its own `docs/stage-N.md`, so a new thread can continue from it.
- **Integration:** after both sides merge, one thread runs the flow end to end.

## Stages (draft order)

1. Monorepo scaffold: see [stage-1.md](stage-1.md)
2. Docker Compose, Kafka, PostgreSQL per service, migrations, one-command start: see [stage-2.md](stage-2.md)
3. Happy path + outbox: see [stage-3.md](stage-3.md)
4. Reliability: idempotency, retries, DLQ, 2 min payment timeout, compensations
5. Storefront: see [stage-5.md](stage-5.md). Part 1 runs on mocks in parallel with stages 2 to 4
6. Console + monitoring + Prometheus/Loki: see [stage-6.md](stage-6.md)
7. Tests (real Kafka, 500-order chaos test) and README
8. Kubernetes + Terraform

## Open (Mark decides)

- Exact stage order and boundaries; `monitoring` as its own stage or not
- Table schemas
- Can a customer pay for the same order again after a failed payment (stage 4)
- Payment arriving after the reservation expired; reservation TTL
- Graceful shutdown; projection rebuild; how the chaos panel stops a service

At the end of planning, remind Mark to study Kafka, microservice architecture and Turborepo in depth.
