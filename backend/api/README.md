# Fusha Backend API

NestJS modular monolith: REST under `/api/v1`, PostgreSQL through Prisma, OpenAPI contract in `../../contracts`. Decisions: `docs/adr/0001`–`0005`. Rules: `.claude/rules/backend.md`.

## What exists (Phase 1 foundation)

- Validated environment configuration. Startup fails fast and never echoes values.
- RFC 9457 Problem Details for every error, with stable codes from `contracts/errors/error-codes.yaml`.
- Strict request validation. Unknown fields are rejected with `unknown_field`.
- `X-Request-Id` correlation on every response.
- Fail-closed authentication guard. Only routes marked `@Public()` are reachable, because no credential verifier exists until the authentication contract is frozen.
- `/health/live` and `/health/ready` (readiness checks PostgreSQL), outside the versioned prefix.
- Swagger UI at `/api/docs` when `SWAGGER_ENABLED=true`. Startup rejects this in production.
- Prisma client wired through the pg adapter. The schema has **no tables yet**: tables arrive with their approved domain gates.

There are no business modules yet (`src/modules/README.md`).

## Run locally

```bash
docker compose -f ../../docker/compose.yaml up -d postgres   # PostgreSQL 18
cp .env.example .env
npm ci
npm run prisma:generate
npm run start:dev                                             # http://localhost:3000
```

## Checks

| Command                    | What it does                                                                                    |
| -------------------------- | ----------------------------------------------------------------------------------------------- |
| `npm run check`            | Format, Prisma validate and generate, lint, typecheck, unit and e2e tests, contract lint, build |
| `npm run test:integration` | Integration tests against PostgreSQL (needs `DATABASE_URL`)                                     |
| `npm run contract:lint`    | Redocly lint of `contracts/openapi/v1/openapi.yaml`                                             |

The e2e contract test fails when implemented routes differ from the non-draft operations in the contract. Draft operations must not be implemented.

## Layout

```text
src/
├── main.ts                  HTTP entry
├── app.module.ts            root module, global guard and filter
├── app.setup.ts             prefix, versioning, validation, CORS, helmet, Swagger
├── config/environment.ts    environment validation
├── health/                  probes
├── shared/{kernel,http,auth,persistence}
└── modules/                 business modules (none yet)
```

Toolchain and versions: `TOOLCHAIN.md`.
