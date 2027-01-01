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
| `/orders`, `/orders/[id]` | order list; timeline across services, cause tree, duplicates and retries, final state, logs of the order | same; logs from Loki |
| `/topics` | topics, partitions, consumer groups, lag now and for 15 minutes, throughput, p95 processing time | metrics, Prometheus |
| `/dead-letters` | failed message, error, attempts; replay selected or discard | stage 4 (DLQ) |
| `/chaos` | failures on purpose, stop a service, run 500 orders, invariants live | stage 4, simulated payments |

The header of every page except `/login` shows how many services are ready. Dark theme only, as in the brief. Order and correlation ids are UUIDs: show the first 8 characters, copy the full value.

## How data flows

- `monitoring` reads every topic with its own consumer group and saves each message to its own database. It never changes orders. Its tables can be dropped and rebuilt from Kafka; operator decisions (replayed, discarded) are kept in a separate table, because Kafka does not have them.
- It cannot use the shared `EventConsumer`: that one drops duplicates and stops on a broken message, and the console has to show both. A message is identified by topic + partition + offset, so an event published twice is two rows with one `eventId`.
- Lag comes from the Kafka admin API and is exported as a metric. Its history and other charts come from Prometheus, logs from Loki. The browser never calls either of them, only our API.
- A million unread events: `monitoring` saves in batches, the browser gets only the newest page and asks for older ones by position. Pause remembers the last position and continues from it.

## Contract

Schemas: `shared/src/contracts/monitoring.ts`. All under `gateway`, operator only except login and refresh.

| Request | Answer |
|---|---|
| `POST /ops/auth/login` (`loginRequestSchema`), `/refresh`, `/logout`, `GET /ops/profile` | cookies; `operatorSchema` |
| `GET /ops/services`; live changes in `GET /ops/services/stream` (SSE) | `serviceStatesSchema`; `serviceStateStreamSchemas` |
| `GET /ops/events` with `kafkaMessageFiltersSchema` and `pageCursorSchema` | `kafkaMessagesPageSchema`, 50 per page |
| `GET /ops/events/stream` with the same filters (SSE) | `kafkaMessageStreamSchemas` |
| `GET /ops/orders` with `before`, `GET /ops/orders/:id`; signals in `GET /ops/orders/stream` and `GET /ops/orders/:id/stream` (SSE) | `orderSummariesPageSchema`; `orderTraceSchema`; `changeStreamSchemas` |
| `GET /ops/topics`; live changes in `GET /ops/topics/stream` (SSE) | `topicsSchema`, lag history for 15 minutes; `topicStreamSchemas` |
| `GET /ops/dead-letters` with `before`, `POST .../replay`, `POST .../discard` with `deadLetterSelectionSchema`; signals in `GET /ops/dead-letters/stream` (SSE) | `deadLettersPageSchema`; 204; `changeStreamSchemas` |
| `GET /ops/chaos`, `PUT /ops/chaos/settings`, `POST /ops/chaos/runs`, `POST /ops/chaos/services/:name/stop` and `/start` | `chaosStateSchema`; 204 |

- `position` is the row number in the `monitoring` database. Pages are always newest first. `before` returns the 50 closest older messages, `after` the 50 closest newer ones; `hasMore` is about the same direction. Page numbers would repeat rows, because new events shift the list.
- Filters run on the server.
- Separate streams, because every page shows the ready services, but only `/events` needs all Kafka messages and only `/topics` needs the metrics.
- A message that cannot be read has `event: null`, `rawValue` and `error`.
- After a rebuild from Kafka positions change, so operator decisions are stored by topic, partition and offset.

## Console pages (steps 1 to 7)

All pages are built. Login, events, orders, topics, dead letters, chaos and service states use the real API and need a running backend with an operator. Structure and data rules are the same as in the storefront; the language is Ukrainian only, the theme is dark only.

- **Shell:** login, protected pages, navigation, ready services from their own stream, lost-connection state.
- **Events:** TanStack Table with `@tanstack/react-virtual`, so thousands of rows stay fast. Filters are in the URL (`nuqs`), so a filtered view can be opened from a link.
- **Order:** timeline by `receivedAt` (after a rebuild positions do not follow time), cause tree by `causationId`, anomalies, logs.
- **Topics:** table and a Recharts chart of the lag. The numbers come over SSE every 5 seconds, next to the time of the last ones. When the connection is lost, the last numbers stay and the page says so. Without Prometheus the current lag stays visible, the chart is replaced with a message, and message rate and p95 show "немає даних".
- **Dead letters:** list, message viewer, replay and discard with confirmation.
- **Chaos:** controls and invariants.

## Reading Kafka (step 8)

`kafka-reader` in `monitoring` reads every topic from the beginning in batches of up to 500. A batch is saved to `kafka_messages` before its offset is committed; if saving fails, it is read again after 2 seconds. The unique topic, partition and offset make a second read harmless. A repeated `eventId` is saved and marked `isDuplicate`; a broken message is saved with `rawValue` and `error`. Rebuild: stop `monitoring`, run `pnpm --filter @eshop/monitoring events:rebuild`, start it again.

## Console API (step 9)

- **First operator:** a customer registers in the storefront, then `pnpm --filter @eshop/gateway operator:grant <email>` gives the role. No password is kept in the environment.
- **Login:** `/ops/auth` checks the same email and password, but answers "wrong email or password" when the user is not an operator. The access token carries only the user id, so `OperatorGuard` reads the role from the database on every `/ops` request: a customer token in the operator cookie is refused, and a removed role stops working at once.
- **Requests:** `gateway` checks the operator and passes the request to `monitoring` without cookies, with the same `correlationId`. If `monitoring` does not answer, the console gets 503.
- **Live events:** a message is sent to the stream only after it is saved. After a lost connection the console asks for `after` its newest position, so nothing is missed. Every 25 seconds a heartbeat keeps the stream open.
- **Orders:** one `CreateOrder` message is one row of the list. The status is a pure function of all messages of the order. It takes the furthest state reached, not the last message, because after a rebuild the topics are read one after another. A message with an error does not change the status.
- **Live orders and dead letters:** the stream sends only the signal `changed`, and the page loads its data again with the usual GET. The lists have pages, so a new row moves the borders of all loaded pages, and sending one row would leave gaps or repeats. `monitoring` joins changes into at most one signal per second, so 500 orders do not cause 500 reloads. One order gets one more signal five seconds after its last message, because its logs reach Loki later than its events. Replay and discard send a signal too, so a second operator sees the decision. After a lost connection the page reloads by itself.
- **Hidden tabs:** the browser allows only six connections to `gateway` over HTTP/1.1, and every console tab needs two for its streams. Without a limit three open tabs take all six, and every button waits forever. A hidden tab closes its streams and opens them again when the operator returns; the page then loads what it missed. The storefront uses the same code (`shared/src/frontend/event-stream.ts`).
- **Services:** `monitoring` asks `/ready` of every service each 5 seconds, only while someone needs the answer.

## Metrics and topics (step 10)

`/metrics` of every service has the standard Node.js metrics and those of its Kafka consumer. `monitoring` adds what only Kafka knows.

| Metric | From | Meaning |
|---|---|---|
| `kafka_message_duration_seconds` | every consumer | one attempt to process a message, with its transaction; `outcome` is `processed`, `duplicate` or `failed`. The wait before a retry is not included. In `monitoring` it is one saved batch |
| `kafka_message_retries_total` | shared consumer | failed attempts followed by another one |
| `kafka_dead_letters_total` | shared consumer | messages moved to the DLQ |
| `kafka_consumer_group_lag` | `monitoring` | unread messages of a group in a topic |
| `kafka_topic_messages`, `kafka_dead_letter_queue_size` | `monitoring` | messages stored in a topic and in its DLQ |

- **Lag:** end offset minus committed offset. A group that reads a topic but has committed nothing has the whole topic as lag, so a consumer stuck on its first message is visible. `monitoring` updates the numbers every 10 seconds; when Kafka does not answer, it removes them instead of showing old ones.
- **Prometheus** asks every service each 10 seconds. With `pnpm infra:up` it uses the network of the host (`prometheus-local`), because services run outside Docker and a firewall can block containers from reaching the host. With `pnpm stack:up` it uses the Compose network. Only one of the two runs, on `localhost:9090`, with the same data. On Docker Desktop host networking has to be enabled in its settings.
- **`GET /ops/topics`:** offsets and lag now come straight from Kafka; messages per minute, p95 for 15 minutes and lag history come from Prometheus. Without Prometheus the answer still has the current lag, `messagesPerMinute` and `p95ProcessingMs` are `null` and the history is empty. `*.dlq` topics are not listed: they belong to `/dead-letters`.
- **`GET /ops/topics/stream`:** sends the same list every 5 seconds. `monitoring` reads Kafka and Prometheus once for all open pages, and not at all when nobody watches (`repeat-while-watched.ts`). When Kafka does not answer, nothing is sent and the stream stays open, so the time on the page shows that the numbers are old. Prometheus collects its data every 10 seconds, so message rate and p95 change less often than the lag.

To check: open `/topics` in the console, stop `inventory`, create orders and see its lag grow without a reload; start it again and the lag returns to zero.

## Logs of an order (step 11)

- **Sending:** every service writes JSON logs to its output, as before, and `pino-loki` sends the same lines to `LOKI_URL` every 2 seconds from a separate thread. Nothing has to read files or containers, so it works the same with `pnpm dev`, `pnpm stack:up` and in a cluster. When Loki does not answer, its copy of the lines is lost without a message; the output of the service still has them and the service keeps working.
- **Labels:** only `app`, `service`, `level` and `hostname`. `correlationId` stays inside the line: every label value makes a new stream, and one stream per order would slow Loki down.
- **Finding:** `GET /ops/orders/:id` asks Loki for lines with any `correlationId` of the order's messages or with its `orderId`. The second part finds work without a request, such as the timer that cancels unpaid orders. The search starts one minute before the first message.
- **Handlings:** the shared consumer writes `outcome` (`processed`, `duplicate`, `retry`, `dead-letter`) and `attempt` to its log line, together with the `eventId`. `monitoring` builds `handlings` from these fields, not from the text of the message.
- **Loki** keeps logs for 30 days in a Docker volume. By default it slows down writes when the disk is 90% full; here the limit is 98%, because a developer's disk is often that full.

If Loki does not answer, the order is shown with empty `handlings` and `logs`, and `monitoring` logs a warning.

To check: set a wrong `STRIPE_SECRET_KEY` for `payments`, create an order and open it in the console. It shows five failed attempts and then the dead letter.

## Unbroken trace (step 12)

An event gets its `causationId` from the event being processed. Work that starts without an event has nothing to take it from, so the service saves the id beforehand:

| Work without an event | Its cause | Saved in |
|---|---|---|
| Stripe webhook: `PaymentSucceeded`, `PaymentFailed`, `PaymentRefunded` for late money | `PaymentRequested` | `payments.requestEventId` |
| Timer for unpaid orders: `OrderCancelled`, `CancelPayment` | `StockReserved`, because it starts the timer | `orders.stockReservedEventId` |
| Email loop: `EmailSent` | `OrderConfirmed` or `OrderCancelled` | `emails.causationId`, with `emails.correlationId` |

- **`EmailSent`** has `orderId` and `kind` (`customer`, `shop`, `cancellation`). The address is not in it: the trace does not need it. A paid order has two such events, a cancelled one has one.
- **Sending:** the email goes out first, then one transaction sets `sentAt` and writes `EmailSent` to the outbox. A crash between the two sends the email again, but `EmailSent` is still written once. An email that failed has no event until a repeat succeeds.
- Without `SMTP_USER` and `SMTP_PASS` the email is only logged, and `EmailSent` is still published.
- The new columns can be empty: orders, payments and emails saved before them have no known cause, so their trace keeps the gap.

`monitoring` reads `notifications.events` too, so the topic must exist before it starts: `pnpm infra:up` creates it.

To check: open a paid order in the console. The cause tree has one root, `CreateOrder`, and ends with two `EmailSent`.

## Dead letters (step 14)

A message that a service could not process waits in `<topic>.dlq` for the operator, who replays or discards it on `/dead-letters`.

- **Saving:** `kafka-reader` reads `*.dlq` together with the event topics, but saves them to their own table `dead_letters`, so they are not shown in the events as duplicates. The key and the value are stored as bytes, because a replay must send exactly the original message. Where, why and when it failed comes from the [headers](stage-4.md). A missing or broken header gets a fallback (for an empty error, "The error has no description"), so one strange message does not stop the reader.
- **Replay:** the original key and value go back to the original topic, so the `eventId` is the same. Every service that reads the topic gets the message: those that processed it before skip it, the one that failed tries again. If it fails again, it comes back as a new dead letter that waits for a decision.
- **Discard** only saves the decision. The message stays in Kafka and in the list.
- **Decisions** are in `dead_letter_decisions`, by topic and the place in the DLQ. The place in the original topic is not unique: several services can fail on the same message. `events:rebuild` clears `dead_letters` and keeps the decisions. A dead letter without a decision is `pending`.
- **One decision per dead letter:** the decision is inserted first, then the messages are published, then the transaction commits. A parallel request for the same dead letter waits at the insert, sees the saved decision and does nothing.

| Failure | What happens |
|---|---|
| Kafka does not accept the messages within 10 seconds | 503, the decision is not saved, the dead letter is still `pending` |
| `monitoring` stops after publishing, before the commit | The dead letter is still `pending`. A second replay sends the same `eventId`, and the services skip it |
| The selection has unknown or already decided positions | They are ignored, the answer is 204 |

One request takes up to 1000 dead letters.

To check: rename the table `products` in the `inventory` database and create an order. After about 30 seconds `OrderCreated` is in the dead letters with six attempts. Rename the table back and replay the message: the order becomes `reserved`.

## Chaos (step 15)

`/chaos` breaks the system on purpose, to show that every order still ends correctly. It works only with `CHAOS_ENABLED=true`; without it the settings are always zero, the scenario cannot start and nothing is simulated.

- **Settings** are saved in the `monitoring` database. Every service with an outbox asks `GET /chaos/settings` every 2 seconds, so a restarted service gets them again. When `monitoring` does not answer, a service keeps the last ones.
- **Duplicates:** `OutboxPublisher` publishes the chosen event twice with the same `eventId`, before it sets `sentAt`.
- **Wrong order:** `OutboxPublisher` leaves the chosen row for 2 seconds, and later rows overtake it. A row is postponed only once, so nothing is lost even with 100%.
- Both settings change every event of the shop, not only the scenario.
- **Failed and slow payments** change only simulated payments. Real orders always use Stripe.
- **Simulated payment:** `PaymentRequested` v2 has `isSimulated`. `payments` saves `autoPayAt` instead of opening a Stripe page, and `simulated-payments` later calls the same `acceptMoney` or `failPayment` as the Stripe webhook. The time is in the database, so a restart does not lose the payment. Version 1 is read as a real payment.
- **Stop and start a service:** `monitoring` sends the command to Docker through `docker-proxy`. The proxy accepts only start and stop of `orders`, `inventory`, `payments` and `notifications`; `monitoring` never gets the Docker socket. It works only with `pnpm stack:up`, otherwise the answer is 503.

## Scenario of 500 orders (step 16)

- **Start:** one transaction saves the run, the ids of its orders and one `CreateOrder` per order in the outbox of `monitoring`. If `monitoring` stops, the rest is published after its start. `gateway` does not know these orders, so customers never see them.
- **Products:** `inventory` creates two hidden products at its start: one with a million units and one with 100, so many orders compete for the last units. `gateway` does not save them, so a customer cannot order them. This is also how `orders` knows that a payment is simulated.
- **Emails** of these orders have an address in `scenario.invalid`, also for the shop's copy. `notifications` only logs them.
- **Next run** can start when the previous one is finished or has stuck orders.

The invariants are calculated from the messages in Kafka, not from the tables of the services:

| Invariant | Violation |
|---|---|
| `stock-not-negative` | A scenario product was sold in confirmed orders of all runs more than it had at the start |
| `every-order-finished` | An order of the last run has no `OrderConfirmed` or `OrderCancelled` 5 minutes after the start. Before that it is in progress |
| `no-double-charge` | An order of the last run has more than one `PaymentSucceeded` with different `eventId` |

To check: set failed payments 35%, delay 2000 ms, duplicates 30%, wrong order 20%, start 500 orders, and stop `payments` for a few seconds. All orders finish and there are no violations.

## Reasons

| Decision | Why |
|---|---|
| `console` goes through `gateway` | One entrance with one login; `monitoring` stays closed to the browser |
| Filters on the server | A million events cannot be filtered in the browser |
| The role is checked in the database, not in the token | A token lives 15 minutes, so a removed operator would keep access for that time. The price is one query by id per request |
| Separate operator session | The same browser can be a customer and an operator |
| A dead letter is replayed to its original topic, not only to the service that failed | Kafka cannot send to one group. Consumers are idempotent, so the others lose nothing |
| Services send logs to Loki themselves | A collector such as Alloy reads containers, and with `pnpm dev` the services are not in containers |
| New event `EmailSent`, not only logs | The end of the order is visible in the trace and survives a rebuild |
| Simulated payments for the scenario | 500 orders cannot be paid by hand on Stripe pages. Normal orders keep Stripe |
| Services ask `monitoring` for chaos settings over HTTP | It is not order logic. A Kafka topic would need a saved copy of the settings in every service |
| The scenario does not go through `gateway` | 500 orders would need a customer account and would meet the request limit |
| Services are stopped through the Docker API behind a limited proxy | Only start and stop of our own services are allowed. Works with `pnpm stack:up` |

## Limits

With wrong order turned on, `PaymentSucceeded` can overtake `PaymentLinkCreated`. `orders` confirms such an order from `reserved` and skips the late link. If `CancelPayment` overtakes `PaymentRequested`, the payment is not cancelled; this needs `orders` to be stopped for 2 minutes between the two. A scenario product is never refilled: after the last units are sold, orders for them are cancelled with `OUT_OF_STOCK`.

A replayed event is processed later than the events that followed it. A finished order does not change its status, so a replay cannot bring back an order that was already cancelled. `PaymentRequested` replayed for such an order opens a Stripe page that `orders` ignores and the customer never sees. Decisions belong to the data in Kafka: if the Kafka volume is deleted, delete the `monitoring` database too.

An order shows its first 1000 log lines, and nothing older than 30 days. A message without a readable event has no `eventId`, so its dead letter is not among the handlings. A message that is not valid JSON is visible in the events, but not in the trace of its order, because its `orderId` cannot be read.

Prometheus calculates a rate from at least two samples, so the first message after a start is not in messages per minute and p95.
