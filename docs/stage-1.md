# Stage 1: monorepo scaffold

**Goal:** six empty NestJS services that build, start, log JSON and answer `/health` and `/metrics`, a validated event envelope, and two empty Next.js apps.

**Not in this stage:** Docker, Kafka, DB, business logic, real pages (stages 5 and 6).

One step = one review. Before each step Mark picks any open choice and explains the step in his own words.

Versions checked on npm 2026-12-28: NestJS 12.7, Turborepo 2.11, Biome 2.6, Zod 4.6, nestjs-pino 5.3, pnpm 12.31.

## Who does what

Mark runs two threads and approved starting the scaffold on 2026-12-28.

- **Backend thread:** steps 1 to 8. It alone edits root files and `shared/**` in this stage.
- **Frontend thread:** steps F1 and F2, only in `frontend/**`. It starts after steps 1 to 3 are done and reviewed; until then it prepares the options for F1.
- New dependencies change the shared `pnpm-lock.yaml`, so only one thread installs at a time.

## Steps

### 1. Workspace root
- `package.json` (private, `packageManager`, `engines`), `pnpm-workspace.yaml` with `backend/*`, `frontend/*`, `shared`. `.gitignore` and `.dockerignore` already exist.
- Shared dependency versions in the pnpm `catalog`, so all services use the same ones.
- Node: an LTS line supported by all tools (24 or 26). Check what Mark has installed first.
- Done when: `pnpm install` succeeds.

### 2. TypeScript and Biome
- `tsconfig.base.json`: strict, `nodenext`, `experimentalDecorators`, `emitDecoratorMetadata`.
- TypeScript 6.x, not 7: Nest CLI 12 depends on `~6.0`.
- One root `biome.json`. For `backend/**`: allow parameter decorators and turn off `useImportType`. Otherwise Biome can suggest `import type` for injected classes, which breaks Nest DI.
- Done when: `pnpm lint` passes.

### 3. Turborepo
- `turbo.json`: `build` (depends on `^build`, outputs `dist/**`), `dev` (persistent, no cache), `lint`, `typecheck`, `test`.
- Done when: `turbo run build` runs, and real caching is confirmed in step 4.

### 4. `shared/src/contracts`
- `EventEnvelope` Zod schema with the seven agreed fields and its inferred type.
- A lookup by `type + version` that returns a clear "unknown type/version" result.
- No real event schemas yet: they come with stage 3.
- `causationId` is nullable: the first event in a chain has no cause.
- Test: valid envelope, missing field, unknown version. Contract breakage is a likely failure point.
- Done when: tests pass and a second `turbo run build` is a cache hit.
- **Choice A:** import compiled `dist` (simple, same as production) or TS source (no rebuild in dev, more setup). Mark chose `dist`.

### 5. First service: `backend/orders`
- Minimal NestJS 12 app, ESM, port from env, env validated at startup, shutdown hooks on.
- Imports `@eshop/shared/contracts` to prove the workspace link.
- Done when: it starts, and a missing env variable stops it with a clear message.
- **Choice B:** env validation with Zod or class-validator.

### 6. Logs, `/health`, `/metrics` in `orders`
- nestjs-pino: JSON logs with `service` and `correlationId`. Take the id from the `x-correlation-id` header or generate a UUID, and return it in the response.
- `/health` with `@nestjs/terminus`: process is alive. Readiness checks for DB and Kafka come in stage 2.
- `/metrics` with `@prometheus-io/client`: default Node.js metrics. The older `prom-client` is deprecated in its favour.
- Done when: `curl` works for both endpoints and a log line carries the sent correlation id.
- **Choice C:** keep this code in each service, or move it to a shared folder (for example `shared/src/backend-infra`).

### 7. Remaining five services
- Repeat the approved `orders` skeleton for gateway, inventory, payments, notifications, monitoring. Each has its own port, not 4000 or 4001 (used by the frontend apps).
- Done when: `pnpm dev` starts all six and every `/health` returns 200.

### 8. `.env.example` and wrap-up
- Document every variable and port. Add real commands to `CLAUDE.md`.
- Done when: on a fresh clone, install, copy env, `build`, `lint`, `test`, `dev` all work.

### F1. `frontend/storefront`
- Empty Next.js 16 app: TypeScript, App Router, SCSS modules (`sass`), no Tailwind. Uses the root tsconfig and Biome.
- One placeholder page with a small SCSS example, explained to Mark (he is new to SCSS).
- Done when: `build`, `lint` and `dev` pass through Turborepo.
- **Choice D:** how to organise SCSS: shared variables and mixins in `shared/` or separately in each app.

### F2. `frontend/console`
- The same approved skeleton on its own port.
- Done when: both apps start next to each other.
- TanStack, React Hook Form and Recharts are added in stages 5 and 6, when first used.

## Choices for Mark

| | Question | Needed before | Suggestion |
|---|---|---|---|
| A | Import `dist` or source | step 4 | chosen: `dist` |
| B | Env validation library | step 5 | chosen: Zod |
| C | Shared service code or copies | step 6 | chosen: `shared/src/backend-infra` |
| D | Shared or per-app SCSS base | step F1 | none yet, present options |
