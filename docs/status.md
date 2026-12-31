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
| 8. Kubernetes and Terraform | not planned in detail |

## Backend

- **In progress:** stage 6, step 8: `monitoring` saves every Kafka message (branch `feat/monitoring`).
- **Next:** stage 6, step 9: events and trace API, SSE stream, operator login under `/ops/auth`. Open decision: how the first operator is created. Option A, a terminal command that gives the role to a registered user (no password is stored anywhere). Option B, email and password in `.env`, created at startup.
- **Then:** steps 10 to 12 (metrics, logs, gaps in the trace), 14 to 16 (dead letters, chaos, 500 orders).

## Frontend

- **Done:** all storefront pages on the real `gateway`; all console pages on mocks.
- **Next:** stage 6, step 13: connect the console pages. Waits for steps 8 to 12.

## Checked by hand

- A paid order with a Stripe test card, from checkout to `confirmed`, and both emails through Gmail.
- An unpaid order is cancelled after 2 minutes; the open order page shows it and the returned stock without a reload.
- Declined card, timeout, late payment and a payment racing the timer in the backend.
- Retries, dead letters and shutdown against a separate Kafka, including PostgreSQL stopped for a while.

**Not checked:** a refund made by real Stripe and shown in the storefront.

## Known problems

- During `pnpm dev`, a rebuild of `shared` can leave an unresolved `@/` import in `backend/payments/dist`, and `payments` stops. Rebuilding `payments` fixes it. Probably `tsc --watch` and `tsc-alias --watch` race.
- `turbo run build test` in one command can fail the tests of `shared`: `test` in `turbo.json` does not wait for the package's own `build`. Run them one after the other.
- `pnpm env:init` does not create `.env.local` for the two Next.js apps. Without it requests go to `/undefined/...`. Copy it from `.env.example`.
- Behind a proxy `gateway` needs `trust proxy`, otherwise all customers share one IP address and one request limit. Needed for stage 8.
- Live updates are sent from memory, so they work with one `gateway` instance. Needed for stage 8.
- Kafka has no login and no access rules. To decide in stage 8.
- There is no CI: checks run only on the developer's computer.
