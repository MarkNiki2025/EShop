# Stage 2: infrastructure

## Problem

Services need Kafka and their own databases, the same on every computer, and the whole project has to start with one command.

## Design

`docker/compose.yml` has two modes:

- `pnpm infra:up`: only PostgreSQL, Kafka, S3Mock (local S3 for product photos), Prometheus, Loki and topic creation. Services run on the host with `pnpm dev`.
- `pnpm stack:up`: everything. The rest of the containers have `profiles: [full]`. Order: healthy PostgreSQL and Kafka, then topics and migrations, then services.

**PostgreSQL:** one container, a database and a user per service, created by `docker/postgres/create-service-databases.sh`. A user can open only its own database. Users have `CREATEDB`, because `prisma migrate dev` needs a temporary database.

**Kafka:** one KRaft node. `localhost:9092` for processes on the host, `kafka:9093` for containers.

**Topics:** the one-time container `kafka-topics` runs `docker/kafka/create-topics.sh`. Every topic has 6 partitions and a `<topic>.dlq` with 1 partition. All topics are kept without a time limit.

**Migrations:** Prisma Migrate, one history per service. `pnpm db:migrate` applies them in development, `<service>-migrate` containers in the full mode.

**Images:** `docker/service.Dockerfile` builds any service (`SERVICE` argument), `docker/next.Dockerfile` any site (`APP` argument). `NEXT_PUBLIC_API_URL` is a build argument, because Next.js writes it into the browser code. Containers run as a non-root user, and `.env` never enters an image.

**`/health` and `/ready`:** `/health` says the process is alive. `/ready` checks PostgreSQL and Kafka, 2 seconds each. Compose uses `/ready`.

## Reasons

| Decision | Why |
|---|---|
| One PostgreSQL with separate databases | Same isolation of data as separate containers, much less memory |
| Topics created by a container, auto-creation off | A typo in a topic name fails instead of creating a new topic |
| Migrations as a separate step | Several instances of a service never migrate at the same moment |
| Prisma 7.10, not 8 | Version 8 has another API without `PrismaClient`; the NestJS guide uses 7 |
| Volume at `/var/lib/postgresql` | `postgres:18` keeps its data there, not in `/data` |

## Failures

- PostgreSQL or Kafka is down: `/health` stays 200, `/ready` returns 503 and recovers without a restart.
- `docker compose stop`: services have 30 seconds to finish the current message.

## How to check

`pnpm stack:up` on empty volumes, then again. Stop PostgreSQL and compare `/health` with `/ready` of `orders`.

## Limits

One Kafka node and replication factor 1: losing its volume loses the events. Kafka has no login.
