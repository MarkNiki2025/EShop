# EShop

Event-driven shop on Kafka: 6 NestJS services, 2 Next.js apps, pnpm monorepo. Mark's trainee test task.

Read `docs/plan.md` (decisions, events, stages) and the current `docs/stage-N.md` before working. Stage 3 is done. In progress: stage 4 (backend) and stage 6 (console), both plans approved by Mark.

## Layout

- `backend/<service>`: gateway, orders, inventory, payments, notifications, monitoring
- `frontend/storefront` (port 4000), `frontend/console` (port 4001)
- `shared/`: one package `@eshop/shared`. Each topic is a folder in `shared/src` with its own import path: `@eshop/shared/contracts` (event envelope, Zod schemas), `@eshop/shared/backend-infra` (logs, `/health`, `/metrics`, env parsing, app start for every backend service), `@eshop/shared/kafka` (`KafkaModule`, `@OnEvent`, `createEvent`, `EventPublisher`). `@eshop/shared/frontend` (HTTP client with token refresh, query client, SSE connection, form controls) is only for the two Next.js apps. The frontend never imports `backend-infra` or `kafka`. SCSS sizes, breakpoints, color names and mixins: `shared/src/styles`
- `docker/`: Compose and infrastructure configs
- `docs/`: short plans in English

### Inside a backend service (same as Mark's Table project)

- `src/api/<feature>`, `src/common`, `src/infra` (env, DB, Kafka), `src/internal`
- Each folder in `src/api` has one module, one controller and one service (Mark's rule). Never add a second service: logic that needs its own service goes to `src/internal/<name>` with its own module and no controller. A feature without HTTP requests (Kafka handlers only) also lives in `src/internal`.

### Inside a frontend app (same as Mark's delivery_food project)

- `src/app`: routes only
- `src/screens/<name>/<Name>Screen.tsx`
- `src/features`
- `src/entities/<entity>/<entity>.{api,queries,types}.ts`
- `src/components/ui`, `src/shared`, `src/styles` (each app sets its own color values in `_themes.scss`)
- Imports go downward only. Alias: `@/`

## Working with Mark

- Talk to Mark in Ukrainian. Files in the repo are in English and short; retell plans to him in Ukrainian in chat.
- Mark wants to understand the project, so teach as you go: short and plain, one idea at a time, with concrete examples from this repo (real files, commands, snippets). No analogies unless he asks. He makes the design decisions.
- Work in small steps. For each step, present the options with an in-depth explanation of each, and let Mark choose.
- Before implementing something that uses a **new** concept, have Mark explain it in his own words. Check the explanation and correct mistakes first. Ask about how the project works (who does what, how data flows), not about rare bugs.
- Do not ask again about concepts he has already explained correctly. So far: outbox publish order, how a pnpm workspace shares one package, what Pino, Loki, Prometheus, Compose and Turborepo each do, why `import type` breaks NestJS injection, what Turborepo takes from cache, why env is validated at startup, and how `correlationId` traces one order through the logs. Add to this list as he learns.
- If a choice is not settled in `docs/plan.md`, do not decide it yourself. Present the options and ask Mark.
- If a library makes life simpler, use it.

## Parallel threads

Several Claude threads may work at once. Details are in "Parallel Claude threads" in `docs/plan.md`.

- **Frontend thread** edits only `frontend/**`. **Backend thread** edits only `backend/**` and `docker/**`.
- **Shared area:** `shared/**`, root configs, the lockfile, `CLAUDE.md`, `docs/plan.md`. Do not change it without Mark's approval, unless the current stage plan assigns that change to your thread.
- One thread changes the shared area or installs dependencies at a time. Tell the other thread what changed.
- Need something outside your area? Stop and ask. Do not work around it with a local copy of a contract.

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
- At most 3 parameters, ideally 0 to 2; with more pass one object. No boolean flag parameters: write two methods.
- Public methods first, then the private ones they call, ordered from general to detail.
- Type every argument and return value explicitly.

### Kafka events

- Envelope: `id, type, version, occurredAt, correlationId, causationId, payload`. Its schema lives in `shared/src/contracts`.
- `eventId` means the envelope `id`: a UUID created once with the event. Retries and republishing keep the same `id`.
- `aggregateId` means the entity the event is about: `orderId` in the order flow. It is carried in `payload`, not as an envelope field.
- `occurredAt` is when the event happened (ISO 8601, UTC), not when it was published. Never use it for ordering.
- Partition key: always `orderId`. The only exception is `products.events`, keyed by `productId`. Order is guaranteed only within one partition of one topic.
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
- **Health:** `/health` says the process is alive and does not check dependencies. DB and Kafka readiness is a separate check, from stage 2.
- **HTTP errors:** use NestJS exceptions with correct 4xx/5xx codes. Log the details with `correlationId`; never return stack traces or DB errors to the client.
- **Git:** branches are `type/short-name` (`feat/...`, `fix/...`, `chore/...`), because git forbids `:` in branch names. Commit and PR titles are `type: description`.
- **One branch, one topic** (Mark's strict rule): a branch contains only changes that match its name. A frontend branch has only frontend changes, a backend branch only backend changes, plus the shared code and docs that this topic itself needs. Anything else goes to its own branch from an updated `main`. Before writing code, check `git branch --show-current`; if the task does not fit the branch, stop and give Mark the command for a new one. Before a commit, check `git status` and list files by name; no `git add .`. Finish and commit one topic before switching to another.
- **One folder:** no git worktrees, Mark finds them confusing. All threads work in this folder: one thread edits at a time, and nobody switches branches while another thread may be working.

## Tests

- Fix every bug together with a test for it.
- Otherwise test only what is likely to break, plus what the task brief requires. No component tests.
- Tests live in a `tests/` folder next to the code they cover.

## Commands

First start: `pnpm install`, `pnpm env:init`, `pnpm infra:up`, `pnpm db:migrate`, `pnpm dev`.

- `pnpm env:init`: creates every missing `.env` in `backend/<service>` and `docker` from its `.env.example`, never overwrites one
- `pnpm infra:up`: starts PostgreSQL and Kafka in Docker and creates the topics; `pnpm infra:down` stops them and keeps the data
- `pnpm stack:up`: builds and starts the whole project in Docker, no `pnpm dev` needed (stop `pnpm dev` first, the ports are the same); `pnpm stack:down` stops it and keeps the data
- `pnpm dev`: starts all services and both frontend apps. One service only: `pnpm exec turbo run dev --filter=@eshop/orders`
- `pnpm build`, `pnpm typecheck`, `pnpm test`: run in every package through Turborepo
- `pnpm db:migrate`: applies the existing migrations of every service; run it before the services start
- `pnpm --filter @eshop/orders migrate:dev --name <name>`: creates and applies a migration after a change in `prisma/schema.prisma`
- `pnpm --filter @eshop/inventory seed`: adds the starting products and their `ProductChanged` events; needs a build, safe to run twice
- `pnpm --filter @eshop/monitoring events:rebuild`: clears the messages saved by `monitoring`; the next start reads Kafka from the beginning. Stop `monitoring` first; needs a build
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

`DATABASE_URL` and `KAFKA_BROKERS`: every service. gateway also has `STOREFRONT_URL` (the only origin CORS allows) and `JWT_ACCESS_SECRET` (at least 32 characters). Every service has `PORT`. payments also has `STRIPE_SECRET_KEY` (test keys only), `STRIPE_WEBHOOK_SECRET` and `STOREFRONT_URL`. notifications also has `SHOP_EMAIL`, and optional `SMTP_USER` and `SMTP_PASS` (Gmail app password); without them emails are only logged. A new variable goes into the service's `envSchema` and its `.env.example` in the same change.
