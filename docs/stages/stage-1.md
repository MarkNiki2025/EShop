# Stage 1: monorepo

## Problem

Six NestJS services and two Next.js apps need the same contracts, logs, health checks and settings. Copies would drift apart, and a different event format in two services breaks the order flow.

## Design

- **Workspace:** pnpm with `backend/*`, `frontend/*` and `shared`. Library versions are in the `catalog` of `pnpm-workspace.yaml`, so every package uses the same one.
- **Tasks:** Turborepo runs `build`, `dev`, `typecheck` and `test` in every package. `build` of a package waits for the packages it uses, and an unchanged package is taken from cache.
- **Lint and format:** one root `biome.json`.
- **Shared code:** one package, `@eshop/shared`, with an import path per topic (`contracts`, `backend-infra`, `kafka`, `frontend`).

`shared/src/backend-infra` gives every service the same start: env validation, JSON logs with `service` and `correlationId`, `/health`, `/ready`, `/metrics`. The correlation id comes from the `x-correlation-id` header or is generated, and is returned in the response.

`shared/src/contracts` holds the event envelope and a lookup of a payload schema by `type` and `version`. An unknown type or version is a separate, clear result.

## Reasons

| Decision | Why |
|---|---|
| Services import compiled `dist` of `shared` | The same files run in development and in Docker. Price: `shared` has to be built first |
| Env is validated with Zod at startup | A missing variable stops the service with a clear message, not in the middle of an order |
| Shared `backend-infra`, no copies | Six copies of logs and health checks would differ after the first fix |
| SCSS sizes, breakpoints and mixins in `shared/src/styles`, colors in each app | The apps look different but share the grid and controls |
| TypeScript 6, not 7 | Nest CLI 12 needs `~6.0` |
| `useImportType` is off for `backend/**` | `import type` removes the class at compile time, and NestJS can no longer inject it |
| `@prometheus-io/client` | `prom-client` is deprecated in its favour |

## How to check

`pnpm build` twice: the second run comes from cache. Remove a variable from a service's `.env` and start it: it stops and names the variable. `curl -i localhost:3001/health` returns 200 and `x-correlation-id`.

## Limits

`dev` runs `tsc --watch` and `tsc-alias --watch` side by side; see the `payments` problem in [status.md](../status.md).
