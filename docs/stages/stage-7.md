# Stage 7: automated checks

## Problem

Unit tests check rules, but the promises of the shop are made between processes: nothing is lost when a service dies, nothing is counted twice, every order ends. Only real services with a real Kafka and PostgreSQL can show that.

## Design

`integration-tests` is a separate package. `pnpm test:integration` builds the services and runs them as they run in production.

- **Testcontainers** starts one Kafka and one PostgreSQL with random ports and deletes them at the end, so the tests never touch the data of `pnpm dev`.
- **Services are real processes** (`node dist/main.js`): `orders`, `inventory`, `payments`, `notifications`, `monitoring`, `gateway`. A test can kill one with `SIGKILL`.
- **Tests look from outside:** they publish a command to Kafka, read all topics with their own consumer group and check the databases. They do not import code of the services.
- **Payments are simulated** with the scenario products of [stage 6](stage-6.md). Late money comes through the real webhook with a signed test message. Stripe itself is never called.
- **`gateway` is used only by the product and live console tests:** in the order process it only passes the command on, so the order tests publish that command themselves.

## What is checked

| File | Checks |
|---|---|
| `order-flow.test.ts` | a confirmed order with one `correlationId` and no gap in causes; no stock; declined payment; payment timeout with late money and one refund; two orders for the last units |
| `delivery.test.ts` | every event of an order sent again changes nothing; an event saved before a crash is sent after the restart; a broken message and an unknown version go to the dead letters without stopping the partition; version 1 of `OrderCancelled` still works |
| `chaos.test.ts` | 500 orders with 35% failed payments, 30% duplicates and 20% events out of order, while `inventory` and `payments` are killed and `orders` restarts |
| `products.test.ts` | products and stock changed by the operator through `gateway`, see [stage 9](stage-9.md) |
| `live-console.test.ts` | live streams of the console: a new order, a change of one order, a new dead letter, the growing lag of a stopped service |

After the 500 orders the test compares the databases: every order is finished, stock is not negative, no unit is lost or created, every confirmed order has exactly one successful payment and no other order has one. It also checks the three invariants of the console and that nothing went to the dead letters.

## GitHub Actions

`.github/workflows/checks.yml` runs on every pull request and on `main`: one job for lint, build, types and unit tests, one for the integration tests. When the second one fails, the logs of the services are attached to the run.

## How to run it

`pnpm test:integration` needs only Docker and takes a few minutes. Logs of the services are in `integration-tests/logs`.

## Limits

- The two minutes of the payment timeout are not waited for: the test moves `expiresAt` into the past.
- The order endpoints of `gateway`, both sites and real Stripe are not covered.
