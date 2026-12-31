# Status

Only the current state. Replace lines that are no longer true, do not add a history: that is what `git log` and merged PRs are for. Open work: `gh pr list`.

## Stages

| Stage | State |
|---|---|
| 1. Monorepo scaffold | done |
| 2. Docker, Kafka, PostgreSQL | done |
| 3. First order through Kafka | done |
| 4. Reliability | done |
| 5. Storefront | done |
| 6. Operator console and monitoring | done |
| 7. Tests with real Kafka, 500 orders, README | not started: no automated tests with real Kafka, no automated 500-order test, no README, no screen recording; 500 orders are run from the console |
| 8. Kubernetes on AWS | planned, not started |

## Backend

- **Done in stage 6:** step 8, `monitoring` saves every Kafka message; step 9, operator login and the console API for events, orders and services; step 10, metrics, Prometheus and `/ops/topics`; step 11, Loki and the logs of an order; step 12, a trace without gaps and `EmailSent`; step 14, dead letters with replay and discard; step 15, chaos; step 16, the scenario of 500 orders with three invariants.
- **Next:** stage 8 (deployment), then stage 7.

## Frontend

- **Done:** all storefront pages on the real `gateway`; console login, events, orders with their logs, topics, dead letters, chaos and service states on the real `gateway`.
- **Next:** nothing planned.

## Checked by hand

- A paid order with a Stripe test card, from checkout to `confirmed`, and both emails through Gmail.
- An unpaid order is cancelled after 2 minutes; the open order page shows it and the returned stock without a reload.
- Declined card, timeout, late payment and a payment racing the timer in the backend.
- Retries, dead letters and shutdown against a separate Kafka, including PostgreSQL stopped for a while.
- Logs, retries, a skipped duplicate and a dead letter of an order on its page in the console; the same page with Loki stopped.
- A dead letter replayed in the console: the order continued; five parallel replays sent one message; a replay with Kafka stopped and a rebuild kept the right states. On a separate Kafka and PostgreSQL.
- Causes of every event for a paid order, a declined card and a timeout with late money, on a separate Kafka with a replaced Stripe client.
- 500 orders twice, with 35% failed payments, 30% duplicates and 20% events out of order: once with `payments` killed and `orders` restarted, once with `inventory` killed. Every order finished, no violations, no dead letters. On a separate Kafka and PostgreSQL, services outside Docker.
- `docker-proxy` with test containers: allowed services stop and start, every other request is refused.

**Not checked:** the stop buttons of the console inside the full `pnpm stack:up`; a refund made by real Stripe and shown in the storefront; Prometheus and Loki inside `pnpm stack:up` (only the config was validated).

## Known problems

- During `pnpm dev`, a rebuild of `shared` can leave an unresolved `@/` import in `backend/payments/dist`, and `payments` stops. Rebuilding `payments` fixes it. Probably `tsc --watch` and `tsc-alias --watch` race.
- `turbo run build test` in one command can fail the tests of `shared`: `test` in `turbo.json` does not wait for the package's own `build`. Run them one after the other.
- Behind a proxy `gateway` needs `trust proxy`, otherwise all customers share one IP address and one request limit. Needed for stage 8.
- `/metrics` has no login and `gateway` is open to the internet. Close it from outside in stage 8.
- Live updates are sent from memory, so they work with one `gateway` instance. Needed for stage 8.
- Kafka has no login and no access rules. Stage 8 closes it with network rules.
- While Kafka does not answer, the pages of the console that read the `monitoring` database can answer 500 for up to a minute. The Kafka metrics of `monitoring` occupy all four threads of the Node.js pool, and a new database connection waits for a free one. With `UV_THREADPOOL_SIZE=32` it did not happen.
- There is no README.
- No test uses a real Kafka: all tests are unit tests.
- There is no CI: checks run only on the developer's computer.
