# Stage 4: reliability

## Problem

Every order has to end as `confirmed` or `cancelled`, whatever breaks. A cancelled order returns its stock and its money, and one bad message must not stop the rest.

## Retries and dead letters

`shared/src/kafka/consumer`

| What happened | What the consumer does |
|---|---|
| Broken message: not JSON, wrong schema, unknown type or version | straight to `<topic>.dlq`; a retry cannot repair it |
| Any other error | retries after 1, 2, 4, 8 and 16 seconds, then the DLQ |
| The database does not answer | keeps retrying every 16 seconds, never the DLQ |
| The service is stopping | stops waiting; the message is read again after the start |

The partition waits during retries, the others continue. After each wait the error goes back to the Kafka client, because a consumer that is silent for 5 minutes is removed from its group.

A dead letter keeps the original key and value. Headers: `original-topic`, `original-partition`, `original-offset`, `consumer-group`, `error`, `attempts`, `failed-at`. The offset is committed only after the DLQ has the message.

On shutdown a service finishes the current message and stops; Compose gives it 30 seconds.

## Cancellation

| Reason | Who notices |
|---|---|
| `OUT_OF_STOCK` | `inventory` sends `StockReservationFailed` |
| `PAYMENT_FAILED` | Stripe webhook `payment_intent.payment_failed`, `payments` sends `PaymentFailed` |
| `PAYMENT_TIMEOUT` | `order-expiry` in `orders`: 2 minutes after the reservation |

`orders` sets `cancelled` and sends `OrderCancelled`. For the last two reasons it also sends `CancelPayment`. Then:

- **inventory** sets `releasedAt` on the reservations of the order and returns the stock. Only reservations without `releasedAt` are returned, so a repeat adds nothing. It sends `StockReleased` and `ProductChanged`. An `OUT_OF_STOCK` order has no reservations.
- **payments** acts by the payment status, see below.
- **notifications** sends an email with the reason.
- **gateway** sets `isStockReturned` and `isRefunded`; the order page shows both.

**Timer.** `expiresAt` is a column, and a loop checks it every second, so the timer survives a restart. The status update has the old status in its condition: a payment and the timer cannot both win.

**Money** (`payment.domain.ts`):

| Payment status | `CancelPayment` arrives | Money arrives |
|---|---|---|
| `pending` | close the Stripe page | confirm |
| `succeeded` | refund | nothing |
| `failed` | close the Stripe page | refund |
| `cancelled` | nothing | refund |
| `refunded` | nothing | nothing |

A refund uses the Stripe key `refund-<paymentId>`, so a repeat does not return the money twice. `CancelPayment` and `PaymentRequested` share a topic and a key, so the cancellation always comes second.

## Event versions

`OrderCancelled` v2 adds `customer`, which the email needs. Topics still hold v1, so its schema stays, and `upgrade-event.ts` turns v1 into v2 on reading with `customer: null`. Handlers see only the current version. No customer means no email, only a warning in the log.

To add a version: a new schema in `events.ts`, a step in `upgrade-event.ts`, then the new number in `currentVersions`. Deploy the readers before the sender.

## Request limits

Per IP address and route in `gateway`: 10 orders a minute, 10 logins and 10 registrations a minute, 120 for any other route. Over the limit: 429 with `RATE_LIMITED`. Live updates are not counted. Values: `backend/gateway/src/common/rate-limits.ts`.

## Reasons

| Decision | Alternative | Why |
|---|---|---|
| Retry in place | separate retry topics | Events of one order keep their order. Price: the partition waits up to 31 seconds |
| Wait for the database | DLQ after all retries | A minute without PostgreSQL would send healthy messages to the DLQ |
| Only `orders` has the timer | `inventory` has one too | Two timers could disagree about the same order |
| A declined card cancels at once | another try within 2 minutes | Simpler states, stock is free sooner |
| Late money is refunded | reserve again and confirm | The stock may already be sold |

## How to check

- Broken JSON in `orders.commands`: it appears in `orders.commands.dlq`, the next message is processed.
- PostgreSQL stopped for a minute: nothing is lost and nothing is in the DLQ.
- An unpaid order: after 2 minutes it is cancelled and the stock is back.
- A declined Stripe test card: `PAYMENT_FAILED`.

## Limits

- The timer starts with the reservation. While `inventory` is down, an order stays in `created` and continues when it is back.
- Dead letters are replayed only by an operator in the console, see [stage 6](stage-6.md).
- Behind a proxy all customers share one limit until `trust proxy` is set.
- A failed refund goes through the normal retries. From the Stripe webhook it is repeated by Stripe.
