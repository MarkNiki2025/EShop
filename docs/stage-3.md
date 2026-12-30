# Stage 3: first order through Kafka

Approved by Mark on 2026-12-29. Before each step Mark explains it in his own words.

**Goal:** an order sent from the storefront reaches `confirmed` through Kafka, and the storefront shows real products, orders and live updates.

**Not in this stage:** retries with backoff, DLQ, payment failures and timeout, reservation expiry, returning stock (all stage 4).

## Who knows what

- `inventory` owns products and stock. `orders` owns orders. `payments` owns charges. `gateway` owns what the browser needs.
- Kafka is the only channel between services (task brief), also for reading. A service that needs foreign data keeps its own copy, built from events.
- The browser sends only `productId` and `quantity`. Prices never come from the browser.

## Changes to agreed rules (approved)

- New topic `orders.commands` (key `orderId`): `gateway` passes a new order to `orders`. The brief forbids a direct HTTP call here.
- New topic `products.events` (key `productId`): `ProductChanged` with name, price, photo and available stock. Keyed by product, because stock changes of one product must stay in order. Exception to "the key is always `orderId`".
- Event topics keep messages without a time limit. Kafka's default is 7 days, after which a copy could not be rebuilt from zero, as the brief requires.

## Branches

One topic each: `feat/order-flow` (steps 1 to 8), `feat/gateway` (steps 9 to 12), `feat/storefront-api` (step 13). Each starts from `main` after the previous one is merged.

## Part 1: order path

1. **Kafka code in `shared`**: publish and consume with Zod validation, offset commit only after success, `correlationId` restored into the logs, `causationId` filled in. Duplicate protection through `processed_events` is included from the start. Kafka joins `/ready`. The client is a native module: allow its install script in `pnpm-workspace.yaml` and check that it loads in the Docker image. Until stage 4 a failing message stops its partition and is tried again.
2. **Event schemas** in `shared/src/contracts`, all version 1: the happy path, `CreateOrder`, `ProductChanged`, and the out-of-stock pair below.
3. **inventory: products.** Tables, seed data, photos, `ProductChanged` through the outbox.
4. **orders: create.** Tables, own copy of product names and prices, `CreateOrder` handler, `OrderCreated` with items, prices and total. The order stores the name and price of each item at the moment of purchase and never recalculates them. `outbox.service.ts` and `outbox.publisher.ts`.
5. **inventory: reserve.** All items or none, in one transaction: `UPDATE ... WHERE stock >= quantity`. Success: `StockReserved`. Not enough: `StockReservationFailed`, and `orders` cancels with `OUT_OF_STOCK`. Nothing was reserved, so there is nothing to return.
6. **payments: charge.** `orders` creates a `paymentId` and sends it in `PaymentRequested`; it is unique in `payments`, so a repeated event never charges twice. `orders` asks for a new attempt only after the previous one failed, and the database allows only one successful payment per `orderId`. In this stage there is one attempt. Real Stripe in test mode (Mark, 2026-12-30): `payments` creates a hosted Checkout page, saves the payment and sends `PaymentLinkCreated` (`orderId`, `paymentId`, `url`). Stripe calls a webhook in `payments`; only a verified, paid webhook leads to `PaymentSucceeded`, never the return page. Only `payments` knows about Stripe. Keys live in `.env`.
7. **orders: finish.** `StockReserved` → status `reserved`, send `PaymentRequested`; `PaymentLinkCreated` → `payment`; `PaymentSucceeded` → `confirmed`, send `OrderConfirmed`; `StockReservationFailed` → `cancelled` (`OUT_OF_STOCK`), send `OrderCancelled`. Allowed transitions are pure functions in `order.domain.ts`, with tests.
8. **notifications: real email** on `OrderConfirmed` (Mark's choice), as in his Table project (`Table/backend/src/internal/mail`): `nodemailer` through Gmail, credentials only in `.env`. Without credentials the email is only logged. Always off in tests and the chaos run. One email row per order in the database; a crash between sending and marking it sent can still repeat an email, because SMTP cannot be part of the transaction. A second email goes to the shop owner (`SHOP_EMAIL`): what to pack and where to send it (Mark's idea). `OrderConfirmed` carries the customer, items and total. The handler only saves two rows in `emails`; a loop sends them and repeats only the failed ones.

Done when: a command put into `orders.commands` gives a confirmed order, all log lines share one `correlationId`, two orders for the last item give one confirmed and one cancelled, and a repeated event changes nothing.

## Part 2: gateway and storefront

9. **Reading**: `gateway` gets Prisma and its own tables, filled from events. `GET /products`, product photos.
10. **Login**: registration (email, name, phone, address), login, logout, `GET /profile`. JWT as in Mark's Table project (`Table/backend/src/api/auth`): a short access token and a long refresh token. Both live in `HttpOnly` cookies, because `EventSource` cannot send an `Authorization` header; never in `localStorage`. The refresh token can be revoked in the database. When the access token expires, the storefront refreshes it and reconnects live updates. CORS for the exact storefront origin with credentials. Passwords stored only as a hash.
11. **Orders**: `POST /orders` with `Idempotency-Key`, `GET /orders`, `GET /orders/:id`, only the customer's own orders. A new order must be readable right after the `POST`, before `orders` has processed it. `gateway` rejects unknown products before sending `CreateOrder`: `orders` keeps retrying such a command, which blocks its partition.
12. **Live updates**: `GET /live-updates` by `live-updates.ts`, with a heartbeat. Order updates go only to their owner. Sent from memory after the DB commit (`runAfterCommit`), so it works with one `gateway` instance; several instances (Kubernetes) need a shared channel, for example Postgres `LISTEN/NOTIFY`.
13. **Connect the storefront**: mocks off, registration and login pages (frontend thread, stage 5 step 8).

## Choices for Mark

| | Question | Needed before | Suggestion |
|---|---|---|---|
| A | KafkaJS or `@confluentinc/kafka-javascript` | step 1 | chosen: `@confluentinc/kafka-javascript` |
| B | Where `orders` gets prices: own copy from `products.events`, or `inventory` sends them in `StockReserved` | step 2 | chosen: own copy from `products.events` |
| C | Order, product and stock tables | steps 3, 4 | discussed at the step |
| D | Photos served by `gateway` from a Docker volume, or by a separate nginx | step 3 | chosen: `gateway` |
| E | Payment key: `orderId`, or a separate payment id | step 6 | chosen: a separate `paymentId` |
| F | Users in `gateway`, or in a new `users` service | step 10 | chosen: `gateway` |
| G | Session in the database, or JWT in the cookie | step 10 | chosen: JWT, as in Table |
| H | Payment: simulated, or Stripe; card on the Stripe page or on our site; webhook to `payments` or `gateway` | step 6 | chosen: Stripe page, webhook to `payments` |

## Checked on 2026-12-29

Both clients of choice A, on Node 26 with Kafka 4.4.0: 1500 messages, manual commit, a second consumer joining and leaving in the middle. Each lost 0, duplicated 0 and kept the order within a key. KafkaJS prints a harmless `TimeoutNegativeWarning` on Node 26 and has had no release since February 2023. Confluent's client is maintained, but it is a native module: 30 MB instead of 3 MB, and pnpm must be allowed to run its install script.
