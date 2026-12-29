# Stage 2: infrastructure

**Goal:** Kafka and PostgreSQL start in Docker Compose, services have their own databases with migrations, and the whole project starts with one command.

**Not in this stage:** the Kafka wrapper, outbox, order logic and business tables (stage 3), Prometheus and Loki (stage 6).

One step = one review. Mark picks the open choice and explains new concepts before each step.

## Checked on 2026-12-28

- Images: `apache/kafka:4.4.0` (KRaft, no ZooKeeper), `postgres:18`. Pin versions, never `latest`.
- KafkaJS 2.2.4 was tested against Kafka 4.4.0 in a sandbox: create topic, idempotent producer, consumer group, manual offset commit and admin offsets all worked. Rebalancing and long runs were not tested.
- Prisma: `latest` on npm is 8.0.1, released 6 days ago with a different API (no `PrismaClient`). The NestJS guide uses Prisma 7, so pin `prisma`, `@prisma/client` and `@prisma/adapter-pg` to 7.10.
- `postgres:18` keeps data in `/var/lib/postgresql`, so mount the volume there, not in `/var/lib/postgresql/data`.

## Steps

### 1. PostgreSQL in Compose
- `docker/compose.yml`: `postgres`, named volume, healthcheck.
- A database and a user per service. Each user can open only its own database (tested in the sandbox for one PostgreSQL with several databases).
- First check that port 5432 is free on Mark's computer.
- **Choice A:** one PostgreSQL with six databases, or six containers.

### 2. Kafka in Compose
- One node, healthcheck, two addresses: `localhost:9092` for services started by `pnpm dev`, `kafka:9093` for services in containers.
- Auto-creation of topics is off, so a typo in a topic name fails instead of creating a new topic.
- Topics from `plan.md`: 6 partitions each, DLQ 1 (as in the brief's mockup). DLQ name: `<topic>.dlq`, as in the brief's mockup.
- **Choice B:** who creates the topics.

### 3. Prisma in `orders`
- `DATABASE_URL` in `envSchema` and `.env.example`. Layout as in Table: `prisma/schema.prisma`, `prisma.config.ts`, client in `src/generated` (not committed), `PrismaService` in `src/infra/prisma`.
- First migration: `outbox` and `processed_events`, the two technical tables already agreed. Mark chose `sentAt` over a `sent` flag. Local database users have `CREATEDB`, because `prisma migrate dev` needs a temporary database.
- Done when: the migration applies to an empty database, and running it again changes nothing.

### 4. Prisma in the other services
- Repeat the approved setup for inventory, payments and notifications. notifications has only `processed_events`: it sends no events.
- gateway and monitoring get an empty database now and Prisma when their tables are decided.
- **Choice C:** when migrations run.

### 5. `/ready`
- `/health`: the process is alive. `/ready`: the database answers (gateway and monitoring have no database client yet, so only the process). The Kafka check joins in stage 3 with the wrapper.
- Done when: with PostgreSQL stopped, `/health` returns 200 and `/ready` returns 503; after it starts again, `/ready` recovers without a restart.

### 6. Dockerfiles
- One pattern for all services: multi-stage build from the repo root, only the needed packages, non-root user. Next.js apps get their own variant.
- Mark chose one shared file: `docker/service.Dockerfile` (`--build-arg SERVICE=orders`) for the six services, `docker/next.Dockerfile` (`--build-arg APP=storefront`) for the Next.js apps. `NEXT_PUBLIC_API_URL` is a build argument, because Next.js writes it into the browser code. `.env` never enters an image.
- Services stop cleanly on `docker compose stop`.

### 7. One command
- Development: Compose runs only Kafka and PostgreSQL, services run with `pnpm dev`.
- Full start: one Compose command runs everything in order: healthy database and Kafka, topics, migrations, services. Mark chose Compose profiles: everything beyond the infrastructure has `profiles: [full]` in the same `docker/compose.yml`. Each service with a database has its own `<service>-migrate` container on the same image.
- Done when: it works on a fresh clone with empty volumes, and again on the second start. Add the commands to `CLAUDE.md`.

## Choices for Mark

| | Question | Needed before | Suggestion |
|---|---|---|---|
| A | One PostgreSQL with six databases, or six containers | step 1 | chosen: one PostgreSQL with six databases |
| B | Topics created by a one-time Compose container, or by the services at start | step 2 | chosen: one-time container |
| C | Migrations as a separate step before start, or inside each service at start | step 4 | chosen: separate step, `pnpm db:migrate` |
