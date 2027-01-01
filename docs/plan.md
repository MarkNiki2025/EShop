# EShop plan

Event-driven shop on Kafka (trainee test task). Correctness under duplicates, delays and crashes beats feature count. Current state: [status.md](status.md).

## Layout (pnpm workspaces)

- `backend/<service>`: NestJS: gateway, orders, inventory, payments, notifications, monitoring
- `frontend/storefront`, `frontend/console`: Next.js, two separate apps
- `shared/`: one package `@eshop/shared`, a folder and an import path per topic
  - `shared/src/contracts`: event envelope + Zod event schemas
  - `shared/src/kafka`: Kafka wrapper and outbox
  - `shared/src/backend-infra`: logs, health, metrics, env parsing
  - `shared/src/frontend`, `shared/src/styles`: code and SCSS used by both Next.js apps
- `docker/`: Compose, Prometheus and Loki configs

## Decisions

- **Tooling:** pnpm, Turborepo, Biome. Compose runs containers; Turborepo runs dev/build/test/lint.
- **Service code:** NestJS modules; saga rules are pure functions in `*.domain.ts` (no Nest, Kafka or DB imports).
- **Boundaries:** Kafka is the only channel between services for order logic. One PostgreSQL database per service, no shared tables.
- **DB:** Prisma + Prisma Migrate. Stock changes only by an update with the condition `stock >= quantity`, never by reading and then writing.
- **Product photos:** a private AWS S3 bucket, served through `gateway`, so addresses do not depend on the storage. Not PostgreSQL, because photos make the database and its backups grow. S3Mock replaces S3 in development and tests.
- **Kafka:** thin own `KafkaModule` over `@confluentinc/kafka-javascript`: manual offset commit after success only, retries with growing backoff, DLQ.
- **Idempotency keys (mandatory):** `POST /orders` takes an `Idempotency-Key` header; the same key returns the same order. Payment is protected by a unique `paymentId` created by `orders`, so one order is never charged twice.
- **Validation:** Zod for events and frontend forms, class-validator for backend HTTP DTOs.
- **Frontend:** TanStack Query/Table, SCSS (no Tailwind), React Hook Form, Recharts, SSE for live updates.
- **Logs/metrics:** nestjs-pino + AsyncLocalStorage; `/health` and `/metrics` everywhere. Prometheus + Loki, no Grafana: `frontend/console` shows the data through `monitoring` (PromQL, LogQL, Kafka admin).

## Frontend and backend

- Browser to backend: HTTP only. The frontend never touches Kafka or a database.
- `console` talks only to `gateway` too, which passes `/ops` to `monitoring`.
- `storefront` talks only to `gateway`: requests over HTTP, live updates over SSE.
- Order flow: POST to `gateway`, quick "accepted" response, services work through Kafka, status changes come back over SSE.
- After a lost SSE connection the client reconnects and gets the current state.
- `frontend/*` never imports `backend/*`. From `shared` it may import only `contracts`, `frontend` and `styles`.

## Events

Envelope: `id, type, version, occurredAt, correlationId, causationId, payload`. One Zod schema per type+version. All are at v1 except `OrderCancelled`, `PaymentRequested`, `CreateProduct` and `ProductChanged`, which are at v2. Unknown version goes to DLQ. Message key: `orderId`, except `products.commands` and `products.events` (`productId`). Event topics are kept without a time limit, so read copies can be rebuilt.

| Topic | Events |
|---|---|
| orders.events | OrderCreated, OrderConfirmed, OrderCancelled |
| inventory.events | StockReserved, StockReservationFailed, StockReleased |
| payments.commands | PaymentRequested, CancelPayment |
| payments.events | PaymentLinkCreated, PaymentSucceeded, PaymentFailed, PaymentRefunded |
| orders.commands | CreateOrder |
| products.commands | CreateProduct, ChangeStock |
| products.events | ProductChanged, StockChangeRejected |
| notifications.events | EmailSent |
| DLQ | messages that could not be processed |

Happy path: CreateOrder, OrderCreated, StockReserved, PaymentRequested, PaymentLinkCreated, PaymentSucceeded, OrderConfirmed.

## Outbox

`shared/src/kafka/outbox` (the table is in each service): `outbox.service.ts` writes, `outbox.publisher.ts` sends. One DB transaction writes the order and the outbox row (`sentAt` empty). The publisher polls in row order, publishes to Kafka, THEN sets `sentAt`. A crash in between causes a duplicate, which idempotent consumers drop by unique `eventId`.

## Stages

1. Monorepo scaffold: see [stage-1.md](stages/stage-1.md)
2. Docker Compose, Kafka, PostgreSQL per service, migrations, one-command start: see [stage-2.md](stages/stage-2.md)
3. Happy path + outbox: see [stage-3.md](stages/stage-3.md)
4. Reliability: retries, DLQ, 2 min payment timeout, returned stock and money: see [stage-4.md](stages/stage-4.md)
5. Storefront: see [stage-5.md](stages/stage-5.md)
6. Console + monitoring + Prometheus/Loki: see [stage-6.md](stages/stage-6.md)
7. Tests with a real Kafka, 500-order chaos test, GitHub Actions: see [stage-7.md](stages/stage-7.md)
8. Kubernetes (k3s) on AWS EC2, then Terraform: see [stage-8.md](stages/stage-8.md)
9. Products managed by the operator, categories, search and filters: see [stage-9.md](stages/stage-9.md)
