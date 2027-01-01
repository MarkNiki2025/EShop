# Stage 3: an order through Kafka

## Problem

An order touches stock, payment and email in different services. A crash, a repeated message or two customers buying the last item must not lose an order, charge twice or sell what is not there.

## Who owns what

| Service | Owns | Copies built from events |
|---|---|---|
| `inventory` | products, stock, reservations | |
| `orders` | orders and their status | product names and prices |
| `payments` | payments, everything about Stripe | |
| `notifications` | emails to send | |
| `gateway` | customers, sessions | products, orders for reading |

Services exchange data only through Kafka. The browser sends only `productId` and `quantity`: prices never come from it.

## Flow

```mermaid
sequenceDiagram
  participant B as Browser
  participant G as gateway
  participant O as orders
  participant I as inventory
  participant P as payments
  participant N as notifications
  B->>G: POST /orders
  G-->>B: 202, orderId
  G->>O: CreateOrder
  O->>I: OrderCreated
  I->>O: StockReserved
  O->>P: PaymentRequested
  P->>O: PaymentLinkCreated
  Note over B,P: The customer pays on the Stripe page
  P->>O: PaymentSucceeded
  O->>N: OrderConfirmed
```

`gateway` reads the same events, updates its copy of the order and sends the new status to the browser. Not enough stock: `StockReservationFailed`, and `orders` cancels with `OUT_OF_STOCK`.

Statuses: `created` → `reserved` → `payment` → `confirmed`; `cancelled` is possible before `confirmed`. `reserved` → `confirmed` happens when `PaymentSucceeded` overtakes `PaymentLinkCreated`: they are sent by different paths, so their order is not guaranteed. Rules: `canChangeStatus` in `backend/orders/src/internal/orders/order.domain.ts`.

## Kafka code (`shared/src/kafka`)

**Sending.** Business code calls `OutboxService.add` in its own transaction, so the change and the event are saved together or not at all. `OutboxPublisher` reads unsent rows every 500 ms in their order, publishes, then sets `sentAt`. A crash between the two sends the event again with the same `id`.

**Receiving.** A method with `@OnEvent("OrderCreated")` gets the validated event and a transaction. `EventConsumer` saves the event `id` in `processed_events` in the same transaction; if it is already there, the event is skipped. The offset is committed after the transaction.

**Context.** While an event is handled, logs carry its `correlationId`, and `createEvent` copies it and fills `causationId`. `runAfterCommit` delays an action, such as a message to the browser, until the transaction is saved.

## Details by service

- **inventory:** an order is reserved completely or not at all. Each product is changed by an update with the condition `stock >= quantity`, so two orders cannot take the last item. Products are changed in the order of their id, otherwise two orders with the same products can block each other.
- **orders:** saves name and price of each item at the moment of the order and never recalculates them.
- **payments:** `orders` creates `paymentId`. It is the primary key in `payments` and the Stripe idempotency key, so a repeated `PaymentRequested` returns the same page. A partial unique index allows one successful payment per order. Only a signed Stripe webhook with a paid session confirms the payment; opening the return page proves nothing.
- **notifications:** the handler only saves rows in `emails`: one for the customer, one for the shop (`SHOP_EMAIL`). A loop sends them every 2 seconds, or after a minute if something failed. Without `SMTP_USER` and `SMTP_PASS` emails are only logged.

## HTTP API of `gateway`

Schemas: `shared/src/contracts`. Errors: `{ code, message, correlationId }`.

| Request | Answer |
|---|---|
| `GET /products` | all products, open to guests |
| `GET /photos/<file>` | product photo |
| `POST /auth/register`, `/auth/login` | the customer; sets both cookies |
| `POST /auth/refresh`, `/auth/logout` | 204 |
| `GET /profile` | the signed-in customer |
| `POST /orders` with `Idempotency-Key` | 202 and `orderId` |
| `GET /orders`, `GET /orders/:id` | only the customer's own orders |
| `GET /live-updates` | SSE: `product.stock` to everyone, `order.status` to the owner |

**Orders.** The same customer and key always get the same order, also for two requests at once (unique index). `gateway` saves the order itself, so it can be read right after the `POST`. An unknown product is rejected here: in `orders` it would fail every retry.

**Login.** Passwords are hashed with `argon2`. Access is a 15 minute JWT, refresh is a random token stored only as a hash. Both cookies are `HttpOnly`, `SameSite=Strict` and live 30 days, so an expired JWT gives 401 and the site can refresh it. Each refresh replaces the token. The old one works for 10 more seconds, because two tabs may refresh together; using it later ends the session, because it may be stolen. An unknown email takes as long as a wrong password, so emails cannot be guessed by time.

**Live updates.** Sent from memory after the commit, with a heartbeat every 25 seconds.

**Photos.** Files are in `backend/gateway/photos`: photos and SVG pictures drawn from Lucide icons. In Kubernetes they are part of the `gateway` image, so a new picture needs a new image. In Docker they are in the `gateway-photos` volume, which is filled from the image only while it is empty.

## Reasons

| Decision | Why |
|---|---|
| `@confluentinc/kafka-javascript` | KafkaJS has had no release since February 2023. In a test with 1500 messages and a changing group both lost and repeated nothing. Price: a native module of 30 MB |
| `orders` keeps a copy of prices | It can price an order while `inventory` is down |
| `products.commands` and `products.events` have the key `productId` | Stock changes of one product must stay in order. Every other topic uses `orderId` |
| `*.events` topics are kept forever | A copy can be rebuilt from zero |
| `paymentId`, not `orderId`, is the payment key | A second attempt for one order stays possible |
| Stripe Checkout page | Card data never reaches our site |
| Webhook goes to `payments` | Only `payments` knows about Stripe |
| Customers live in `gateway` | Only `gateway` needs them; an order carries its own copy of the contact data |
| JWT in cookies | `EventSource` cannot send an `Authorization` header, and scripts cannot read `HttpOnly` cookies |

## How to check

`stripe listen` (see `CLAUDE.md`), sign in, order, pay with a Stripe test card. All log lines of the order share one `correlationId`. Two orders for the last item: one is confirmed, one is cancelled. Tests: `order.domain`, `payment.domain`, `refresh-token.domain`, `shared/src/kafka`.

## Limits

- A crash between sending an email and saving `sentAt` sends it again: SMTP cannot join the transaction.
- Live updates reach only the browsers of the same `gateway` instance.
