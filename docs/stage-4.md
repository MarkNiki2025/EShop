# Stage 4: reliability

Draft, 2026-12-30. Mark goes through it part by part; nothing is implemented before he approves it.

**Goal:** every order ends as `confirmed` or `cancelled`, whatever breaks. A cancelled order returns its stock and its money. One bad message never blocks the rest.

**Already works (stage 3):** outbox, duplicates skipped through `processed_events`, offset committed only after success, allowed status changes in `order.domain.ts`, `cancelled` with `OUT_OF_STOCK`.

**Not in this stage:** showing and replaying the DLQ, chaos, simulated payments (stage 6); tests with real Kafka and 500 orders (stage 7).

## What is missing today

- `event-consumer.ts` repeats a failed message every second forever. A broken message blocks its partition for good.
- Nothing ends an unpaid order: it stays in `payment`, and its stock is gone.
- `inventory` does not remember what it reserved for which order, so it cannot return it.
- A declined card is ignored: `payments` reads only successful webhooks.
- A Stripe page stays open for 24 hours, so a customer can pay for a cancelled order.
- `reserve` locks products in the order of the request. Two orders with the same products in a different order can block each other (PostgreSQL deadlock).

## Part 1: retries and DLQ (`feat/retries-dlq`)

1. **Two kinds of errors.** Broken message (not JSON, wrong schema, unknown type or version): straight to the DLQ. Any other error: temporary, retried. `parseEvent` throws its own error class, so the consumer can tell them apart.
2. **Retries** after 1, 2, 4, 8 and 16 seconds, in place, then the DLQ. If the database does not answer, the message is never sent to the DLQ: the service keeps waiting for the database. It must return control to the Kafka client between rounds, because a consumer silent for 5 minutes is removed from its group. The delay list is a pure function with a test. Waiting stops at shutdown, and the message is read again after the start.
3. **DLQ.** The original message goes unchanged to `<topic>.dlq` with the same key. Headers: original topic, partition, offset, consumer group, error, attempts, time. The offset is committed only after the DLQ has the message.
4. **Shutdown.** The service finishes the current message and then stops. `stop_grace_period: 30s` in Compose, because Docker kills after 10 seconds by default. The outbox loop stops between messages, not between batches.

Done when: a message with broken JSON lands in the DLQ and the next one is processed; with PostgreSQL stopped for a minute nothing is lost and nothing lands in the DLQ; stopping a service in the middle of a message neither loses nor repeats its result.

## Part 2: cancellation (`feat/order-cancellation`)

5. **inventory: reservations.** Table `reservations` (order, product, quantity, `releasedAt`), written together with the stock change. Products are locked in the order of their id. `OrderCancelled` returns the stock once and sends `StockReleased` and `ProductChanged`. An out-of-stock order has no reservation, so nothing is returned.
6. **orders: 2 minute timer** (choice C). `reserved` sets `expiresAt`. A loop reads expired orders from the database and cancels them with `PAYMENT_TIMEOUT`, so the timer survives a restart. The update has the current status in its condition: a payment and the timer cannot both win.
7. **payments: declined card** (choice D). The `payment_intent.payment_failed` webhook gives `PaymentFailed`; `orders` cancels with `PAYMENT_FAILED`.
8. **payments: close and refund** (choice E). `orders` sends `CancelPayment` to `payments.commands`. It has the same key as `PaymentRequested`, so it always comes after it. An open Stripe page is expired. If the money has already arrived, or arrives later, `payments` returns it with the Stripe idempotency key `refund-<paymentId>` and sends `PaymentRefunded`.
9. **notifications and storefront.** An email about the cancellation with the reason. The order page shows that the stock was returned, and the refund if there was one (frontend thread).

Done when: a declined card, a timeout and a late payment each end in `cancelled`, stock is back to its old value, the money is returned, and repeating any of these events changes nothing. Every branch has a test in `order.domain.ts` or next to its service.

## Part 3: event versions (`feat/event-versions`)

10. **Version 2** (choice F). `OrderCancelled` v2 adds `customer`, which the email in step 9 needs. Old v1 messages stay in Kafka and must still be readable, so v1 keeps its schema and is converted when read. Consumers learn v2 first, then `orders` starts to send it. An unknown version goes to the DLQ. Done together with the email from step 9.

## Part 4: request limit (`feat/rate-limit`)

11. `gateway` limits only sign-in today; the brief wants a limit on requests. Add one for `POST /orders` and a wider one for the rest, with `RATE_LIMITED` and 429. Live updates are not counted.

## Choices for Mark

| | Question | Needed before | Suggestion |
|---|---|---|---|
| A | Retry in place (the partition waits up to 31 s), or in separate retry topics (nothing waits, but events of one order can swap) | step 2 | chosen: in place |
| B | Database down after all retries: DLQ anyway, or keep waiting | step 2 | chosen: keep waiting |
| C | Who ends an unpaid order: only `orders`, or `inventory` also has its own timer | step 6 | only `orders`: two timers can disagree and sell the same item twice |
| D | Declined card: cancel the order at once, or let the customer try another card until the 2 minutes end | step 7 | cancel at once, as in the brief; "order again" already exists |
| E | Money arrives after the cancellation: refund, or try to reserve again and confirm | step 8 | refund |
| F | Which event gets version 2 | step 10 | `OrderCancelled`: it really needs a new field |

## Changes to agreed rules (need Mark's OK)

- New events: `StockReleased` (`inventory.events`), `PaymentFailed` and `PaymentRefunded` (`payments.events`), `CancelPayment` (`payments.commands`).
- `CLAUDE.md` changes: a database that does not answer is never a reason for the DLQ.

## Checked on 2026-12-30

`@confluentinc/kafka-javascript` 1.11.1, Node 26, Kafka 4.4.0. One message kept its handler busy for 15 seconds: the other 5 partitions received all their messages meanwhile, and its own partition continued in order. `disconnect()` during a 4 second handler waited until it finished and its offset was committed. Stripe 23.4 types: a Checkout page can expire on its own no earlier than after 30 minutes, so it has to be closed with `sessions.expire`, which works only while it is open.
