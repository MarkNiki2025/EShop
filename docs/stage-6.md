# Stage 6: operator console and monitoring

Approved by Mark on 2026-12-30. Before a step with a new concept Mark explains it in his own words.

**Goal:** `frontend/console` shows what happens inside Kafka and the services, and lets the operator repair and break things on purpose.

## Changes to agreed rules (approved)

- New topic `notifications.events` (key `orderId`) with `EmailSent`.
- New user role `operator` in `gateway`.
- `console` talks only to `gateway`, which passes `/ops` requests and the event stream to `monitoring`. This is not order logic, so HTTP between these two is allowed.
- The operator session is separate from the customer one: login, refresh and logout live under `/ops/auth/...` in `gateway` and use their own cookies (for example `opsAccessToken`, `opsRefreshToken`). Cookies ignore the port, so shared names would replace the storefront session in the same browser.
- Command and `*.dlq` topics are kept without a time limit too, like `*.events`. Otherwise the `monitoring` tables cannot be fully rebuilt.
- The first commit on `feat/console` also brings `docs/plan.md` in line: link to this file, the new topic, and the closed open item about `console` access.

## Pages

| Route | Shows | Needs first |
|---|---|---|
| `/login` | operator login; every other page redirects here without an operator session | `/ops/auth` in `gateway` |
| `/events` | live stream of all events; filters by service, type, `correlationId`, errors only; pause without losing events; export | `monitoring` reads Kafka |
| `/orders`, `/orders/[id]` | order list; timeline across services, cause tree, duplicates and retries, final state, logs of the order | same, Loki |
| `/topics` | topics, partitions, consumer groups, lag now and for 15 minutes, throughput, p95 processing time | metrics, Prometheus |
| `/dead-letters` | failed message, error, attempts; replay selected or discard | stage 4 (DLQ) |
| `/chaos` | failures on purpose, stop a service, run 500 orders, invariants live | stage 4, simulated payments |

The header of every page except `/login` shows how many services are ready. Dark theme only, as in the brief. Order and correlation ids are UUIDs: show the first 8 characters, copy the full value.

## How data flows

- `monitoring` reads every topic with its own consumer group and saves each message to its own database. It never changes orders. Its tables can be dropped and rebuilt from Kafka; operator decisions (replayed, discarded) are kept in a separate table, because Kafka does not have them.
- It cannot use the shared `EventConsumer`: that one drops duplicates and stops on a broken message, and the console has to show both. A message is identified by topic + partition + offset, so an event published twice is two rows with one `eventId`.
- Lag comes from the Kafka admin API and is exported as a metric. Charts come from Prometheus, logs from Loki. The browser never calls either of them, only our API.
- A million unread events: `monitoring` saves in batches, the browser gets only the newest page and asks for older ones by position. Pause remembers the last position and continues from it.

## Contract (step 1, approved)

Schemas: `shared/src/contracts/monitoring.ts`. All under `gateway`, operator only except login and refresh.

| Request | Answer |
|---|---|
| `POST /ops/auth/login` (`loginRequestSchema`), `/refresh`, `/logout`, `GET /ops/profile` | cookies; `operatorSchema` |
| `GET /ops/services`; live changes in `GET /ops/services/stream` (SSE) | `serviceStatesSchema`; `serviceStateStreamSchemas` |
| `GET /ops/events` with `kafkaMessageFiltersSchema` and `pageCursorSchema` | `kafkaMessagesPageSchema`, 50 per page |
| `GET /ops/events/stream` with the same filters (SSE) | `kafkaMessageStreamSchemas` |
| `GET /ops/orders` with `before`, `GET /ops/orders/:id` | `orderSummariesPageSchema`; `orderTraceSchema` |
| `GET /ops/topics` | `topicsSchema`, lag history for 15 minutes |
| `GET /ops/dead-letters` with `before`, `POST .../replay`, `POST .../discard` with `deadLetterSelectionSchema` | `deadLettersPageSchema`; 204 |
| `GET /ops/chaos`, `PUT /ops/chaos/settings`, `POST /ops/chaos/runs`, `POST /ops/chaos/services/:name/stop` and `/start` | `chaosStateSchema`; 204 |

- `position` is the row number in the `monitoring` database. Pages are always newest first. `before` returns the 50 closest older messages, `after` the 50 closest newer ones; `hasMore` is about the same direction. Page numbers would repeat rows, because new events shift the list.
- Filters run on the server (choice H).
- Two streams, because every page shows the ready services, but only `/events` needs all Kafka messages.
- A message that cannot be read has `event: null`, `rawValue` and `error`.
- After a rebuild from Kafka positions change, so operator decisions are stored by topic, partition and offset.

## Part 1: pages on mocks (`feat/console`)

As in stage 5: contract first, then MSW, then the pages. The structure, axios, TanStack Query and SCSS rules are the same as in the storefront.

1. **Contract** in `shared/src/contracts/monitoring.ts`: HTTP responses and SSE messages for all pages, the operator login and profile, and the producer service of each event type (the envelope does not have it).
   Before step 2 (`refactor/shared-frontend`): code needed by both apps moved from the storefront to `@eshop/shared/frontend` and `shared/src/styles`. Texts and color values stay in each app.
2. **Shell**: `/login` (React Hook Form + Zod) and logout, page protection, navigation, dark colors, ready services, mocks, loading, error and lost-connection states.
3. **Events**: TanStack Table, `@tanstack/react-virtual` for long lists, filters kept in the URL (`nuqs`), so a filtered view can be reopened from a link.
4. **Order trace**: timeline, cause tree by `causationId`, anomalies, logs.
5. **Topics and lag**: table and Recharts line chart.
6. **Dead letters**: list, message viewer, replay and discard with confirmation.
7. **Chaos**: controls and invariants.

## Part 2: real data (`feat/monitoring`)

8. **Read Kafka**: `retention.ms=-1` for command and `*.dlq` topics in `docker/kafka/create-topics.sh`, Prisma, consumer for all topics, event tables, rebuild command.
9. **API**: events, trace, SSE stream. In `gateway`: `/ops/auth` with its own cookies, only `operator` may call `/ops`, a way to create the first operator, and the console address (new env variable) allowed in CORS next to `STOREFRONT_URL`.
10. **Metrics**: processing time, retries, DLQ size and lag in every service through `shared`; Prometheus in Compose; `/topics` data.
11. **Logs**: Loki in Compose, logs of one order in the trace. Retries and skipped duplicates are already logged by the shared consumer, so the trace takes them from there.
12. **Trace gaps**: `PaymentSucceeded` comes from the Stripe webhook and has no `causationId`, so the cause tree breaks there. `payments` saves the id of the `PaymentRequested` event and puts it in. `notifications` sends no event today: add `EmailSent` (key `orderId`) in the new topic `notifications.events`, written to the outbox in the same transaction that marks the email as sent.
13. **Connect the pages** for events, orders and topics, mocks off for them.

## Part 3: after stage 4 (`feat/dead-letters`, `feat/chaos`)

14. **Dead letters**: `monitoring` saves messages from `*.dlq`. Replay publishes the original message with the same `eventId` to its original topic: services that already processed it skip it. Stage 4 must keep in the DLQ message: original topic, partition, offset, consumer group, error, attempts.
15. **Chaos**: simulated payments with failures and delays, duplicate and out-of-order messages, start and stop of a service. Real emails are off during the scenario. Allowed only with `CHAOS_ENABLED=true`.
16. **Scenario**: 500 orders, invariants: stock never negative, every order in a final state, no double charges.

## Choices for Mark

| | Question | Needed before | Suggestion |
|---|---|---|---|
| A | Console talks to `gateway`, which passes requests to `monitoring`, or directly to `monitoring` | step 1 | chosen: `gateway` |
| B | Console language: Ukrainian only, or uk and en as in the storefront | step 2 | chosen: Ukrainian only |
| C | Who may open it: `operator` role in the `gateway` users table, or no login | step 9 | chosen: `operator` role |
| G | Operator session: own cookies and `/ops/auth`, or shared with the storefront | step 1 | chosen: own cookies |
| H | Event filters on the server or in the browser | step 1 | chosen: server |
| D | Email in the trace: new event `EmailSent` in `notifications.events`, or only from logs | step 12 | chosen: new event `EmailSent` |
| E | 500 orders cannot be paid by hand on Stripe pages: add simulated payments next to Stripe, or run the scenario without payment | step 15 | chosen: simulated payments, switched on for the scenario; Stripe stays for normal orders |
| F | Stop a service: through the Docker API behind a limited proxy, or the service kills its own process | step 15 | chosen: Docker API, only start and stop of our own services; works with `pnpm stack:up` |

## Checked on 2026-12-30

`@confluentinc/kafka-javascript` 1.11.1 has the admin methods needed for lag: `fetchTopicOffsets`, `fetchOffsets`, `listGroups`, `describeGroups`. Read in its source, not run against Kafka yet. On npm: TanStack Table 9.3.8, react-virtual 3.15.5, Recharts 3.11.3, nuqs 2.10.3, dockerode 5.0.1.
