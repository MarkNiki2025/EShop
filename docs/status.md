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
| 6. Operator console and monitoring | in progress |
| 7. Tests with real Kafka, 500 orders, README | not planned in detail |
| 8. Kubernetes on AWS | planned, not started |

## Backend

- **Done in stage 6:** step 8, `monitoring` saves every Kafka message; step 9, operator login and the console API for events, orders and services; step 10, metrics, Prometheus and `/ops/topics`; step 11, Loki and the logs of an order; step 12, a trace without gaps and `EmailSent`.
- **Next:** stage 6, step 14: dead letters.
- **Then:** steps 15 and 16 (chaos, 500 orders).

## Frontend

- **Done:** all storefront pages on the real `gateway`; console login, events, orders with their logs, topics and service states on the real `gateway`; dead letters and chaos still on mocks.
- **Next:** connect dead letters and chaos when their API exists (stage 6, steps 14 and 15).

## Checked by hand

- A paid order with a Stripe test card, from checkout to `confirmed`, and both emails through Gmail.
- An unpaid order is cancelled after 2 minutes; the open order page shows it and the returned stock without a reload.
- Declined card, timeout, late payment and a payment racing the timer in the backend.
- Retries, dead letters and shutdown against a separate Kafka, including PostgreSQL stopped for a while.
- Logs, retries, a skipped duplicate and a dead letter of an order on its page in the console; the same page with Loki stopped.
- Causes of every event for a paid order, a declined card and a timeout with late money, on a separate Kafka with a replaced Stripe client.

**Not checked:** a refund made by real Stripe and shown in the storefront; Prometheus and Loki inside `pnpm stack:up` (only the config was validated).

## Known problems

- During `pnpm dev`, a rebuild of `shared` can leave an unresolved `@/` import in `backend/payments/dist`, and `payments` stops. Rebuilding `payments` fixes it. Probably `tsc --watch` and `tsc-alias --watch` race.
- `turbo run build test` in one command can fail the tests of `shared`: `test` in `turbo.json` does not wait for the package's own `build`. Run them one after the other.
- Behind a proxy `gateway` needs `trust proxy`, otherwise all customers share one IP address and one request limit. Needed for stage 8.
- `/metrics` has no login and `gateway` is open to the internet. Close it from outside in stage 8.
- Live updates are sent from memory, so they work with one `gateway` instance. Needed for stage 8.
- Kafka has no login and no access rules. Stage 8 closes it with network rules.
- Mocks work only in `pnpm dev`. A production build of the console hides dead letters and chaos from the menu; opened by address, these pages show an error until their API exists.
- There is no CI: checks run only on the developer's computer.
