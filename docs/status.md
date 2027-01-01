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
| 7. Tests with real Kafka, 500 orders, README | done except the screen recording |
| 8. Kubernetes on AWS | the shop runs on k3s, set up by hand; hardening and Terraform are not done |
| 9. Product management, categories, search | done |

## Backend

- **Done in stage 6:** step 8, `monitoring` saves every Kafka message; step 9, operator login and the console API for events, orders and services; step 10, metrics, Prometheus and `/ops/topics`, live over SSE; step 11, Loki and the logs of an order; step 12, a trace without gaps and `EmailSent`; step 14, dead letters with replay and discard; orders and dead letters update live over SSE; step 15, chaos; step 16, the scenario of 500 orders with three invariants.
- **Done in stage 9:** the operator adds products, with an own photo (stored in S3) or a ready picture, and changes the stock through `products.commands`; products have categories.
- **Next:** nothing planned.

## Frontend

- **Done:** all storefront pages on the real `gateway`, including a page for each product; console login, events, orders with their logs, topics, dead letters, chaos, products and service states on the real `gateway`; search, filters and sorting in the catalog.
- **Next:** nothing planned.

## Deployment

- One EC2 server with k3s at `16.192.59.180`, manifests in `k8s/`, applied by hand with `sudo kubectl apply -f k8s/` after `git pull`. The server has a clone of the repository in `~/EShop`, on `main`.
- Addresses: `https://shop.16.192.59.180.nip.io`, `https://admin.16.192.59.180.nip.io`, `https://api.16.192.59.180.nip.io`. Traefik gets the certificates from Let's Encrypt. HTTPS is required: checkout uses browser functions that work only on secure pages.
- Images are built and pushed by hand to `ghcr.io/markniki2025/<service>:demo`. The API address is built into both frontend images. After a push: `sudo kubectl rollout restart deploy/<service>`.
- Secrets `postgres-secret`, `eshop-secrets` and `s3-secret` (`S3_BUCKET`, `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`) exist only in the cluster. Without `s3-secret` the pod of `gateway` does not start. The server is in `eu-north-1`.
- **Differs from the plan in stage 8:** plain manifests without Kustomize overlays, migrations in init containers, no network policies yet, SSH and the web ports are open to every address.

## Checked by hand

- On the server, from outside: all pods run, the certificates are valid, the API and product photos answer, `/metrics`, `/health` and `/ready` answer 404, the ports of Kafka, PostgreSQL, Prometheus, Loki and Kubernetes are closed.
- A paid order with a Stripe test card, from checkout to `confirmed`, and both emails through Gmail.
- An unpaid order is cancelled after 2 minutes; the open order page shows it and the returned stock without a reload.
- Declined card, timeout, late payment and a payment racing the timer in the backend.
- Retries, dead letters and shutdown against a separate Kafka, including PostgreSQL stopped for a while.
- Logs, retries, a skipped duplicate and a dead letter of an order on its page in the console; the same page with Loki stopped.
- A dead letter replayed in the console: the order continued; five parallel replays sent one message; a replay with Kafka stopped and a rebuild kept the right states. On a separate Kafka and PostgreSQL.
- Causes of every event for a paid order, a declined card and a timeout with late money, on a separate Kafka with a replaced Stripe client.
- 500 orders twice, with 35% failed payments, 30% duplicates and 20% events out of order: once with `payments` killed and `orders` restarted, once with `inventory` killed. Every order finished, no violations, no dead letters. On a separate Kafka and PostgreSQL, services outside Docker.
- A photo saved, saved again and read in the real AWS bucket with the key from `backend/gateway/.env`; the same photo without a key answers 403.
- On the server: a product with an uploaded photo added in the console, the photo saved in the bucket and shown from outside.
- `docker-proxy` with test containers: allowed services stop and start, every other request is refused.

**Not checked:** the full `pnpm stack:up` since product photos moved to S3; login, a paid order, emails and the rest of the console on the server; the stop buttons of the console inside the full `pnpm stack:up`; a refund made by real Stripe and shown in the storefront; Prometheus and Loki inside `pnpm stack:up` (only the config was validated).

## Known problems

- During `pnpm dev`, a rebuild of `shared` can leave an unresolved `@/` import in `backend/payments/dist`, and `payments` stops. Rebuilding `payments` fixes it. Probably `tsc --watch` and `tsc-alias --watch` race.
- `turbo run build test` in one command can fail the tests of `shared`: `test` in `turbo.json` does not wait for the package's own `build`. Run them one after the other.
- Behind a proxy `gateway` needs `trust proxy`, otherwise all customers share one IP address and one request limit. Not done on the server yet.
- Live updates are sent from memory, so they work with one `gateway` instance. Needed for stage 8.
- Kafka has no login and no access rules. It has no public port on the server, but every pod can reach it until network policies are added.
- While Kafka does not answer, the pages of the console that read the `monitoring` database can answer 500 for up to a minute. The Kafka metrics of `monitoring` occupy all four threads of the Node.js pool, and a new database connection waits for a free one. With `UV_THREADPOOL_SIZE=32` it did not happen.
