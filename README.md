# EShop

An online shop where every order travels through independent services that talk only through Kafka. The goal is correctness: an order always ends as confirmed or cancelled, even when messages are repeated, arrive late or a service crashes.

- **Storefront** (`localhost:4000`): catalog with live stock, cart, checkout with Stripe test payments, order status without reloading the page.
- **Operator console** (`localhost:4001`): live event stream, trace and logs of an order, consumer lag, dead letters with replay, and a chaos page that breaks the system on purpose.

**Stack:** Node.js, TypeScript, NestJS, Next.js, Apache Kafka, PostgreSQL, Prisma, Zod, TanStack Query and Table, React Hook Form, SCSS, Prometheus, Loki, Docker Compose, Turborepo.

## Contents

- [Quick start](#quick-start)
- [Test data](#test-data)
- [Services and topics](#services-and-topics)
- [Questions from the brief](#questions-from-the-brief)
- [Trade-offs](#trade-offs)
- [Not done](#not-done)
- [Possible improvements](#possible-improvements)
- [Development](#development)

## Quick start

You need Docker, Node.js 26 or newer and pnpm 12.

Prepare once:

```bash
pnpm install
pnpm env:init
```

Start everything with one command:

```bash
pnpm stack:up
```

It builds the images, starts PostgreSQL, Kafka, Prometheus and Loki, creates the topics, applies the migrations and starts all services and both sites. The first build takes several minutes. `pnpm stack:down` stops everything and keeps the data.

The catalog is empty until the starting products are added:

```bash
docker exec eshop-inventory-1 node dist/infra/prisma/seed.js
```

### Payments

Checkout needs your own Stripe **test** keys. Without them the shop opens, but an order gets no payment page and is cancelled after 2 minutes. The chaos scenario works without Stripe.

1. Put `STRIPE_SECRET_KEY` (`sk_test_...`) into `docker/.env`.
2. Forward the webhooks with the [Stripe CLI](https://docs.stripe.com/stripe-cli) and keep it running:

   ```bash
   stripe listen --all-snapshot --forward-to localhost:3003/webhooks/stripe
   ```

3. Put the `whsec_...` secret it prints into `STRIPE_WEBHOOK_SECRET` in `docker/.env` and run `pnpm stack:up` again.

Emails are only logged until `SMTP_USER` and `SMTP_PASS` are set.

## Test data

- **Products:** the seed adds 28 products with different stock, including one that is sold out and one with a single unit left. It is safe to run twice.
- **Customer:** register in the storefront with any email. There are no ready-made accounts.
- **Operator:** register in the storefront first, then give that user the role and sign in at `localhost:4001`:

  ```bash
  docker exec eshop-gateway-1 node dist/grant-operator.js you@example.com
  ```

- **Stripe test cards:** `4242 4242 4242 4242` is paid, `4000 0000 0000 0002` is declined. Any future date and any CVC.
- **500 orders with failures:** open the chaos page in the console, set failed payments, duplicates and wrong order, start the scenario and stop `payments` or `inventory` while it runs. The page shows three invariants: stock is never negative, every order is finished, nobody is charged twice. It needs `CHAOS_ENABLED=true`, which is already set in the example environment files. The stop buttons work only with `pnpm stack:up`.

## Services and topics

```mermaid
flowchart LR
  storefront([storefront]) -->|HTTP, SSE| gateway
  console([console]) -->|HTTP, SSE| gateway
  gateway -->|HTTP, /ops only| monitoring

  gateway --> oc[[orders.commands]] --> orders
  orders --> oe[[orders.events]] --> inventory & notifications & gateway
  inventory --> ie[[inventory.events]] --> orders & gateway
  inventory --> pr[[products.events]] --> orders & gateway
  orders --> pc[[payments.commands]] --> payments
  payments --> pe[[payments.events]] --> orders & gateway
  notifications --> ne[[notifications.events]] --> monitoring
  stripe([Stripe]) -->|webhook| payments
```

`monitoring` also reads every other topic and every dead letter queue; those arrows are left out.

| Service | Responsibility |
|---|---|
| `gateway` | the only entrance for both sites: login, request limits, live updates |
| `orders` | order status and the rules of the order process |
| `inventory` | products, stock, reservations |
| `payments` | Stripe payments and refunds, simulated payments for the chaos scenario |
| `notifications` | emails |
| `monitoring` | saves every Kafka message and serves the console |

Each service has its own PostgreSQL database. Every topic has 6 partitions and a `<topic>.dlq` for messages that could not be processed.

| Topic | Messages |
|---|---|
| `orders.commands` | `CreateOrder` |
| `orders.events` | `OrderCreated`, `OrderConfirmed`, `OrderCancelled` |
| `inventory.events` | `StockReserved`, `StockReservationFailed`, `StockReleased` |
| `products.events` | `ProductChanged` |
| `payments.commands` | `PaymentRequested`, `CancelPayment` |
| `payments.events` | `PaymentLinkCreated`, `PaymentSucceeded`, `PaymentFailed`, `PaymentRefunded` |
| `notifications.events` | `EmailSent` |

**Successful order:** `CreateOrder` → `OrderCreated` → `StockReserved` → `PaymentRequested` → `PaymentLinkCreated` → `PaymentSucceeded` → `OrderConfirmed`.

**Cancelled order:** no stock, a declined card or 2 minutes without a payment lead to `OrderCancelled` with a reason. Reserved stock is returned, and money that was already taken is refunded.

## Questions from the brief

**1. A service saved the order and crashed before sending the event. What happens next?**
Nothing is lost. The order and its event are written in one database transaction, the event into an `outbox` table. A loop reads unsent rows, publishes them and only then sets `sentAt`. After a restart it finds the unsent row and sends it.

**2. A message arrived twice. How does the service know, and where is this stored?**
Every event has an `id` that stays the same when it is sent again. The consumer inserts it into the `processed_events` table of its own database, in the same transaction as the business change. If the `id` is already there, the event is skipped.

**3. Why is order guaranteed only inside a partition, and which key did you choose?**
A partition is one log read from start to end by one consumer of a group. Different partitions are read in parallel, so nothing orders them against each other. The key is `orderId`, so all events of an order in one topic stay in one partition. Only `products.events` uses `productId`, because there the stock changes of one product must stay in order. Events from different topics can still overtake each other, so `orders` also checks that each status change is allowed.

**4. What makes a message poisonous, and why must one failure not stop the queue?**
A poison message fails every time: it is not JSON, does not match its schema, or has an unknown type or version. It goes to the dead letter queue at once. Other errors are retried after 1, 2, 4, 8 and 16 seconds and then go there too. Otherwise one message would block every order behind it in the partition. A database that does not answer is different: the message is healthy, so the consumer keeps waiting.

**5. The payment succeeded, but the answer was lost. How is this different from a real refusal?**
Silence is never treated as a refusal. An order is marked as paid or declined only by a signed Stripe webhook, which Stripe repeats until we answer. If a request to Stripe gets no answer, it is retried with the same `paymentId` as the idempotency key, so Stripe returns the same payment page and not a second one. If no webhook comes within 2 minutes, the order is cancelled with its own reason, a timeout, and money that arrives later is refunded.

**6. The reservation was released by the timer and the payment arrived later. What about the money and the order?**
The order stays cancelled, because its stock may already be sold to someone else. `payments` sees money for a cancelled payment and refunds it with the key `refund-<paymentId>`, so a repeat does not refund twice. The payment and the timer cannot both win: each changes the status only if it is still the expected one.

**7. How can an event format change without stopping or breaking old services?**
A version in use is never edited. A new one is added next to it, and old messages are upgraded when they are read. Services that read the event are deployed first, the service that sends it last. `OrderCancelled` already went from version 1 to 2 this way. An unknown version goes to the dead letter queue and can be replayed after the update.

**8. What happens during a consumer rebalance, and what about a message in progress?**
When a consumer joins, leaves or stops answering, Kafka divides the partitions again. The offset is committed only after the database transaction, so an unfinished message is read again by the new owner of the partition. If the old owner did manage to save it, the new one finds the `id` in `processed_events` and skips it. During long retries the consumer returns control to the Kafka client after each wait, so it is not removed from the group for being silent.

**9. What happens to the console if it is a million events behind?**
Orders are not affected: `monitoring` has its own consumer group. It reads in batches of up to 500 and saves them to its database. The browser never gets the whole backlog, only the newest page of 50 and older pages on request, with filters applied on the server. Until `monitoring` catches up, the console shows older data, and the lag is visible on the topics page.

**10. Why is exactly-once delivery impossible here, and what do you do instead?**
Kafka, PostgreSQL, Stripe and the mail server have no common transaction. A crash can always happen between doing the work and recording that it is done, so the choice is to risk losing a message or repeating it. We repeat (at-least-once) and make repeats harmless: unique event ids, conditional status updates and Stripe idempotency keys. Email is the exception: SMTP has no such key, so a crash right after sending can send one email twice.

## Trade-offs

| Decision | Gain | Price |
|---|---|---|
| Retries in place, no retry topics | events of one order keep their order | the partition waits up to 31 seconds |
| `orders` directs the whole process | the rules are in one place and easy to test | `orders` knows about every step |
| Outbox is polled every 500 ms | no extra infrastructure | up to half a second of delay per step |
| Services keep copies of data they need | an order can be priced while `inventory` is down | copies are slightly behind |
| A declined card cancels the order at once | simple states, stock is free sooner | the customer has to order again |
| Real Stripe test mode, simulation only for the scenario | real webhooks, refunds and idempotency keys | checkout needs Stripe keys |
| Live updates are sent from memory | no Redis | only one `gateway` instance |
| One PostgreSQL server with a database per service | much less memory | one server is a common point of failure |

More reasons are in the [stage documents](docs/stages).

## Not done

- **Integration tests with a real Kafka.** All automated tests are unit tests. Behaviour with a real Kafka was checked by hand.
- **An automated test of 500 orders.** The scenario is started from the console. By hand it passed twice with failed payments, duplicates, wrong order and killed services: every order finished and no invariant was violated.
- **Screen recording** of the chaos scenario.
- **Several instances of one service.** The outbox loop does not lock its rows, so two instances would publish the same events twice and could mix their order.
- **Bonus items:** OpenTelemetry traces, a schema registry, a Grafana dashboard. Prometheus metrics exist and are shown in the console.
- **Kafka** is one node without a login, enough for a demo and not for production.

What was checked by hand, what was not and the known problems are in [docs/status.md](docs/status.md).

## Possible improvements

The catalog is one list of all products, and a new product needs a code change. Next steps for the shop:

- **Product categories:** each product belongs to a category, and the catalog can be opened by category.
- **Search:** find a product by name.
- **Filters:** by category, price range and availability.
- **Sorting:** by price, name and newest first.
- **Products managed by the operator:** a page in the console where the operator adds products and changes the stock, without a new release.

Categories come first, because the filter and the operator's product form both need them. With more products, search, filters and sorting should run on the server together with pagination, because `GET /products` returns everything at once.

## Development

Services on your computer, infrastructure in Docker. Run once after `pnpm install` and `pnpm env:init`:

```bash
pnpm infra:up
pnpm db:migrate
pnpm build
pnpm --filter @eshop/inventory seed
```

Then start all services and both sites:

```bash
pnpm dev
```

In this mode the Stripe keys go into `backend/payments/.env`, and the operator role is given with `pnpm --filter @eshop/gateway operator:grant you@example.com`. Stop `pnpm dev` before `pnpm stack:up`, because the ports are the same.

| Command | What it does |
|---|---|
| `pnpm lint` | lint and formatting |
| `pnpm typecheck` | types in every package |
| `pnpm test` | unit tests |
| `pnpm build` | build of every package |
| `pnpm infra:down` | stops the infrastructure, keeps the data |

```
backend/    gateway, orders, inventory, payments, notifications, monitoring
frontend/   storefront, console
shared/     event schemas, Kafka code, common backend and frontend code
docker/     Compose and infrastructure configs
k8s/        Kubernetes manifests
docs/       plan, current state, one document per stage
```

- [docs/plan.md](docs/plan.md): architecture and decisions
- [docs/status.md](docs/status.md): current state and known problems
- [docs/stages](docs/stages): how each part works
