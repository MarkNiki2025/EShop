# Stage 6: operator console and monitoring

In progress: which steps are done is in [status.md](../status.md). Parts not built yet are described as a plan.

## Problem

Kafka hides what happens to an order: which service got the message, what was repeated, what failed. `frontend/console` (port 4001) shows it and lets the operator repair and break things on purpose.

## Rules of this stage

- New topic `notifications.events` (key `orderId`) with `EmailSent`.
- New role `operator` in the `gateway` users table.
- `console` talks only to `gateway`, which passes `/ops` requests and streams to `monitoring`. This is not order logic, so HTTP between the two is allowed.
- The operator session has its own routes (`/ops/auth/...`) and cookies (`opsAccessToken`, `opsRefreshToken`). Cookies ignore the port, so shared names would replace the storefront session in the same browser.
- Command and `*.dlq` topics are kept without a time limit, like `*.events`. Otherwise the `monitoring` tables cannot be rebuilt.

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

## Contract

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
- Filters run on the server.
- Two streams, because every page shows the ready services, but only `/events` needs all Kafka messages.
- A message that cannot be read has `event: null`, `rawValue` and `error`.
- After a rebuild from Kafka positions change, so operator decisions are stored by topic, partition and offset.

## Console pages (steps 1 to 7)

All pages are built and work on MSW mocks. Structure and data rules are the same as in the storefront; the language is Ukrainian only, the theme is dark only.

- **Shell:** login, protected pages, navigation, ready services from their own stream, lost-connection state.
- **Events:** TanStack Table with `@tanstack/react-virtual`, so thousands of rows stay fast. Filters are in the URL (`nuqs`), so a filtered view can be opened from a link.
- **Order:** timeline, cause tree by `causationId`, anomalies, logs.
- **Topics:** table and a Recharts chart of the lag.
- **Dead letters:** list, message viewer, replay and discard with confirmation.
- **Chaos:** controls and invariants.

## Reading Kafka (step 8)

`kafka-reader` in `monitoring` reads every topic from the beginning in batches of up to 500. A batch is saved to `kafka_messages` before its offset is committed; if saving fails, it is read again after 2 seconds. The unique topic, partition and offset make a second read harmless. A repeated `eventId` is saved and marked `isDuplicate`; a broken message is saved with `rawValue` and `error`. Rebuild: stop `monitoring`, run `pnpm --filter @eshop/monitoring events:rebuild`, start it again.

## Plan: real data

9. **API**: events, trace, SSE stream, and the readiness of services (`/ops/services` with its live stream) for the console header. In `gateway`: `/ops/auth` with its own cookies, only `operator` may call `/ops`, the role is read from the database on every `/ops` request because the token carries only the user id, and requests are passed to `monitoring` (new env variables `CONSOLE_URL`, allowed in CORS next to `STOREFRONT_URL`, and `MONITORING_URL`). The first operator is a registered user who gets the role from the terminal command `operator:grant <email>`, so no password is kept in the environment. Logs and event handlings in the trace stay empty until step 11.
10. **Metrics**: processing time, retries, DLQ size and lag in every service through `shared`; Prometheus in Compose; `/topics` data.
11. **Logs**: Loki in Compose, logs of one order in the trace. Retries and skipped duplicates are already logged by the shared consumer, so the trace takes them from there.
12. **Trace gaps**: `PaymentSucceeded` comes from the Stripe webhook and has no `causationId`, so the cause tree breaks there. `payments` saves the id of the `PaymentRequested` event and puts it in. `notifications` sends no event today: add `EmailSent` (key `orderId`) in the new topic `notifications.events`, written to the outbox in the same transaction that marks the email as sent.
13. **Connect the pages** for events, orders and topics, mocks off for them.

## Plan: dead letters and chaos

14. **Dead letters**: `monitoring` saves messages from `*.dlq`. Replay publishes the original message with the same `eventId` to its original topic: services that already processed it skip it. The headers of a dead letter are in [stage 4](stage-4.md). An empty `error` header needs a fallback text.
15. **Chaos**: simulated payments with failures and delays, duplicate and out-of-order messages, start and stop of a service. Real emails are off during the scenario. Allowed only with `CHAOS_ENABLED=true`.
16. **Scenario**: 500 orders, invariants: stock never negative, every order in a final state, no double charges.

## Reasons

| Decision | Why |
|---|---|
| `console` goes through `gateway` | One entrance with one login; `monitoring` stays closed to the browser |
| Filters on the server | A million events cannot be filtered in the browser |
| Separate operator session | The same browser can be a customer and an operator |
| New event `EmailSent`, not only logs | The end of the order is visible in the trace and survives a rebuild |
| Simulated payments for the scenario | 500 orders cannot be paid by hand on Stripe pages. Normal orders keep Stripe |
| Services are stopped through the Docker API behind a limited proxy | Only start and stop of our own services are allowed. Works with `pnpm stack:up` |

## Limits

The admin methods for lag (`fetchTopicOffsets`, `fetchOffsets`, `listGroups`, `describeGroups`) exist in the Kafka client, but their use for lag was not tried against a running Kafka.
