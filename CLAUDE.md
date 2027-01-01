# EShop

Event-driven shop on Kafka: 6 NestJS services, 2 Next.js apps, pnpm monorepo.

Before working read `docs/status.md` (what is done, what is next, known problems), then the document of the stage you work on. Decisions and their reasons are in `docs/plan.md`.

## Layout

- `backend/<service>`: gateway, orders, inventory, payments, notifications, monitoring
- `frontend/storefront` (port 4000), `frontend/console` (port 4001)
- `shared/`: one package `@eshop/shared`. Each topic is a folder in `shared/src` with its own import path: `@eshop/shared/contracts` (event envelope, Zod schemas), `@eshop/shared/backend-infra` (logs, `/health`, `/metrics`, API errors, env parsing, app start for every backend service), `@eshop/shared/kafka` (`KafkaModule`, `@OnEvent`, `createEvent`, `EventPublisher`, `ChaosModule`). `@eshop/shared/frontend` (HTTP client with token refresh, query client, SSE connection, form controls) is only for the two Next.js apps. The frontend never imports `backend-infra` or `kafka`. SCSS sizes, breakpoints, color names and mixins: `shared/src/styles`
- `integration-tests/`: tests of all services together with a real Kafka and PostgreSQL. They start the built services as processes and never import their code
- `docker/`: Compose and infrastructure configs
- `docs/`: architecture (`plan.md`), current state (`status.md`), one document per stage (`stages/`). In English

### Inside a backend service

- `src/api/<feature>`, `src/common`, `src/infra` (env, DB, Kafka), `src/internal`
- Each folder in `src/api` has one module, one controller and one service. Never add a second service: logic that needs its own service goes to `src/internal/<name>` with its own module and no controller. A feature without HTTP requests (Kafka handlers only) also lives in `src/internal`.

### Inside a frontend app

- `src/app`: routes only
- `src/screens/<name>/<Name>Screen.tsx`
- `src/features`
- `src/entities/<entity>/<entity>.{api,queries,types}.ts`
- `src/components/ui`, `src/shared`, `src/styles` (each app sets its own color values in `_themes.scss`)
- Imports go downward only. Alias: `@/`

## Git and worktrees

- Branches are `type/short-name` (`feat/...`, `fix/...`, `chore/...`, `docs/...`), because git forbids `:` in branch names. Commit and PR titles are `type: description`.
- One branch, one topic: a branch has only the changes its name promises, plus the shared code and docs that topic needs.
- The main folder stays on `main`; it is where the project is run. Every task gets a branch from an updated `main` in its own worktree, `.claude/worktrees/<name>`. Reuse the worktree while the task continues, do not create a second one.
- A new worktree needs `pnpm install` and the ignored files listed in `.worktreeinclude`. `EnterWorktree` copies them; after `git worktree add` copy them by hand.
- Worktrees isolate code, not the running project: ports, PostgreSQL and Kafka are shared. `pnpm dev`, `pnpm stack:up` and `pnpm db:migrate` run in one place at a time. `lint`, `typecheck`, `test` and `build` can run in any worktree.
- `shared/**`, root configs, the lockfile and `CLAUDE.md` are changed by one open branch at a time. Check `gh pr list` and `git worktree list` first.
- List files by name in `git add`, never `git add .`. Before a PR run `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build`, and write the results in its description.
- Claude makes the branch, commits, push and PR without asking for each of them. The project owner reviews and merges. Claude never merges a PR and never force pushes.
- Remove a worktree only when its PR is merged, `git status` is clean and nothing is unpushed.

## Documentation

- The PR that changes behaviour also updates the stage document and `docs/status.md`.
- A stage document describes how the finished feature works, not how it was built: the problem, the design and its reasons, data flow, contracts, failures, how to check it, limits. No dates, no names, no "we agreed".
- `docs/status.md` holds only the current state. Replace old lines, never append a log.

## Compact instructions

Keep: the current task and branch, decisions with their reasons, unfinished work, results of checks, the exact next step.

## Code rules

- Services never call each other or share tables for order logic. Kafka only.
- Services never import each other's code. Shared code goes in `shared/src/<topic>`.
- Saga rules are pure functions in `*.domain.ts`: no Nest, Kafka or DB imports.
- Zod for events and frontend forms, class-validator for HTTP DTOs.
- SCSS only. Tailwind is forbidden.
- `sass` stays on 1.x: Next.js 16 does not support sass 2 yet.

### Methods

- Start names with a verb and be specific (`calculateTotal`, `filterActiveUsers`), never `process`, `handle` or `manage`. Booleans start with `is`, `has`, `can` or `should`.
- One method, one task. Split validating, saving and sending into separate methods.
- 0 to 2 parameters; 3 or more go into one object. No boolean flag parameters: write two methods.
- Public methods first, then the private ones they call, ordered from general to detail.
- Type every argument and return value explicitly.

### Kafka events

- Envelope: `id, type, version, occurredAt, correlationId, causationId, payload`. Its schema lives in `shared/src/contracts`.
- `eventId` means the envelope `id`: a UUID created once with the event. Retries and republishing keep the same `id`.
- `aggregateId` means the entity the event is about: `orderId` in the order flow. It is carried in `payload`, not as an envelope field.
- `occurredAt` is when the event happened (ISO 8601, UTC), not when it was published. Never use it for ordering.
- Partition key: always `orderId`. The only exceptions are `products.commands` and `products.events`, keyed by `productId`. Order is guaranteed only within one partition of one topic.
- Validate with Zod both before publishing and after receiving. Never trust a parsed message without validation.
- Names: events are PascalCase in the past tense (`StockReserved`); topics are `<domain>.events` or `<domain>.commands`.
- Versioning: one schema per type + version, starting at 1. Never edit a version already in use: add a new one and keep the old one while anything can still read it. Unknown versions go to the DLQ.

### Outbox

- Write the business change and the outbox row in one DB transaction. Never publish to Kafka directly from business code.
- Publish to Kafka first, then set `sentAt`. Never the other way round.
- Delivery is at-least-once: a crash after publishing but before `sentAt` sends the same event again. This is expected, so every consumer must be idempotent.

### Consumers

- In one DB transaction: save the processed `eventId` (unique), apply the business change, and write any outbox rows. If the `eventId` already exists, skip the event.
- Commit the offset only after that transaction commits, or after the message is safely in the DLQ.
- Temporary errors (timeout, failing handler): retry with growing backoff and a limit, then DLQ. A database that does not answer is never a reason for the DLQ: keep waiting.
- Poison messages (invalid JSON or schema, unknown type or version): straight to the DLQ, no retries. One bad message must not block the queue.
- Keep the original message, error and attempt count in the DLQ, so it can be replayed safely with the same `eventId`.

### Engineering conventions

- **No comments in code**, ever: TypeScript, SCSS, tests, YAML, ignore files. Names must explain themselves. Explain in chat; record decisions in `docs/`.
- **Imports:** `@/` points to `src` in every package. Use `@/...` across folders and `./` only inside the same folder. In `backend/**` and `shared/**` keep the `.js` ending; `tsc-alias` turns the alias into a real path after `tsc`. Exception: `shared/src/frontend` is compiled by Next.js, where `@/` means the app, so it uses relative imports without `.js`.
- **TypeScript:** `strict` everywhere. No `any`; treat external data as `unknown` until validated.
- **Logs:** structured JSON through nestjs-pino, no `console.log`. Every request or event log line has `service` and `correlationId`.
- **correlationId:** taken from the HTTP request or generated at the entry point, then copied into every event and restored by the consumer. `causationId` is the `id` of the event that caused this one.
- **Secrets:** only in environment variables. Never commit `.env` or log secrets. Keep `.env.example` current, with fake values.
- **Migrations:** Prisma Migrate only, one history per service, committed with the code that needs it. Never edit an applied migration.
- **Health:** `/health` says the process is alive and does not check dependencies. `/ready` checks PostgreSQL and Kafka.
- **HTTP errors:** use NestJS exceptions with correct 4xx/5xx codes. Log the details with `correlationId`; never return stack traces or DB errors to the client.
- **Libraries:** if a library makes the code simpler, use it.

## Tests

- Fix every bug together with a test for it.
- Otherwise test only what is likely to break, plus what the task brief requires. No component tests.
- Tests live in a `tests/` folder next to the code they cover.

## Commands

First start: `pnpm install`, `pnpm env:init`, `pnpm infra:up`, `pnpm db:migrate`, `pnpm dev`.

- `pnpm env:init`: creates every missing `.env` in `backend/<service>` and `docker` and `.env.local` in `frontend/<app>` from its `.env.example`, never overwrites one
- `pnpm infra:up`: starts PostgreSQL, Kafka, S3Mock (local S3, `localhost:9000`), Prometheus (`localhost:9090`) and Loki (`localhost:3100`) in Docker and creates the topics; `pnpm infra:down` stops them and keeps the data
- `pnpm stack:up`: builds and starts the whole project in Docker, no `pnpm dev` needed (stop `pnpm dev` first, the ports are the same); `pnpm stack:down` stops it and keeps the data
- `pnpm dev`: starts all services and both frontend apps. One service only: `pnpm exec turbo run dev --filter=@eshop/orders`
- `pnpm build`, `pnpm typecheck`, `pnpm test`: run in every package through Turborepo
- `pnpm test:integration`: starts its own Kafka, PostgreSQL and S3Mock in Docker and runs the integration tests, including 500 orders with failures; takes a few minutes
- `pnpm db:migrate`: applies the existing migrations of every service; run it before the services start
- `pnpm --filter @eshop/orders migrate:dev --name <name>`: creates and applies a migration after a change in `prisma/schema.prisma`
- `pnpm --filter @eshop/inventory seed`: adds the starting products, gives a category to the ones saved without it, and sends their `ProductChanged` events; needs a build, safe to run twice
- `pnpm --filter @eshop/monitoring events:rebuild`: clears the messages saved by `monitoring`; the next start reads Kafka from the beginning. Stop `monitoring` first; needs a build
- `pnpm --filter @eshop/gateway operator:grant <email>`: gives the `operator` role to a registered user, needed to sign in to the console; needs a build
- `stripe listen --all-snapshot --forward-to localhost:3003/webhooks/stripe`: sends Stripe test webhooks to local `payments`; its `whsec_` secret goes into `STRIPE_WEBHOOK_SECRET`
- `pnpm lint`: Biome check (lint and formatting); `pnpm format` applies the fixes

## Ports and environment variables

| Service | `PORT` |
|---|---|
| gateway | 3000 |
| orders | 3001 |
| inventory | 3002 |
| payments | 3003 |
| notifications | 3004 |
| monitoring | 3005 |
| storefront | 4000 (fixed in its `package.json`) |
| console | 4001 (fixed in its `package.json`) |

`DATABASE_URL`, `KAFKA_BROKERS`, `LOKI_URL` (where the logs are sent) and `CHAOS_ENABLED` (`false` by default; turns on failures on purpose and the scenario): every service. Every service except monitoring has `MONITORING_URL`, by default `http://localhost:3005`. gateway also has `STOREFRONT_URL` and `CONSOLE_URL` (the only origins CORS allows), `JWT_ACCESS_SECRET` (at least 32 characters), `S3_BUCKET`, `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` and optional `S3_ENDPOINT` (set only for S3Mock, empty for AWS). Every service has `PORT`. monitoring also has the address of every other service (`GATEWAY_URL`, `ORDERS_URL`, `INVENTORY_URL`, `PAYMENTS_URL`, `NOTIFICATIONS_URL`), `PROMETHEUS_URL` and optional `DOCKER_PROXY_URL` (set only in Compose, needed to stop services from the console). payments also has `STRIPE_SECRET_KEY` (test keys only), `STRIPE_WEBHOOK_SECRET` and `STOREFRONT_URL`. notifications also has `SHOP_EMAIL`, and optional `SMTP_USER` and `SMTP_PASS` (Gmail app password); without them emails are only logged. A new variable goes into the service's `envSchema` and its `.env.example` in the same change.
