# Fusha Backend

NestJS modular monolith: REST under `/api/v1`, PostgreSQL through Prisma, OpenAPI contract in `contracts/`. One process (`apps/server`) serves two separate API surfaces over one shared codebase: the Customer API at `/api/v1/customer` (Customer Mobile) and the Management API at `/api/v1/management` (Management Dashboard; Provider routes under `/providers`, Platform Admin routes under `/admin`). Each surface has its own OpenAPI document. Decisions: `docs/adr/0001`–`0006` at the repository root. Rules: `.claude/rules/backend.md`.

This directory is a self-contained npm project. Run every command below from here.

## What exists (Phase 1)

- Validated environment configuration. Startup fails fast and never echoes values.
- RFC 9457 Problem Details for every error, with stable codes from `contracts/errors/error-codes.yaml`.
- Strict request validation. Unknown fields are rejected with `unknown_field`.
- `X-Request-Id` correlation on every response.
- Fail-closed authentication guard. Routes not marked `@Public()` need a Bearer access token whose audience is the route's surface (`customer` or `management`), for a session that is still active and an account that is Active.
- Identity module (`packages/modules/identity`, Phase 1 scope R-01): users, password credentials (scrypt), Google identities (never auto-merged), sessions, rotating hashed refresh tokens with reuse detection, email verification, password reset, account-state enforcement. No roles, memberships or permissions.
- Management authentication (frozen contract `contracts/openapi/v1/management/paths/auth.yaml`): the refresh token is only the HttpOnly `fusha_mgmt_rt` cookie, with the `X-CSRF-Protection: 1` header and an exact `Origin` check. Customer authentication stays draft until A6.
- Transactional outbox (`outbox_events`) with an in-process dispatcher (`SKIP LOCKED`, leases, retries with backoff), delivering authentication email over SMTP (Mailpit locally).
- `/health/live` and `/health/ready` (readiness checks PostgreSQL), outside the versioned prefix.
- Swagger UI per surface at `/api/docs/customer` and `/api/docs/management` when `SWAGGER_ENABLED=true`. Startup rejects this in production.
- Prisma 6 client wired through the pg adapter, one instance per process (Nest-managed singleton in `PersistenceModule`). Committed SQL migrations in `prisma/migrations`; tables arrive with their approved domain gates.

The only business module is `identity` (`packages/modules/README.md`).

## Run locally

```bash
docker compose -f docker/compose.yaml up -d postgres mailpit   # PostgreSQL 18, Mailpit (UI http://localhost:8025)
cp .env.example .env
npm ci
npm run prisma:generate
npm run prisma:migrate:deploy
npm run start:dev                                                # both API surfaces, http://localhost:3000
```

## Checks

| Command                    | What it does                                                                                                                                                             |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run check`            | Format, Prisma validate and generate, lint, typecheck, unit and e2e tests, contract lint, build                                                                          |
| `npm run test:integration` | Applies migrations, then integration tests against PostgreSQL and Mailpit. **Truncates tables**: point `DATABASE_URL` at a disposable database, for example `fusha_test` |
| `npm run contract:lint`    | Redocly lint of `contracts/openapi/v1/customer.yaml` and `management.yaml`                                                                                               |

The e2e contract test fails, per surface, when implemented routes differ from the non-draft operations in that surface's contract, and when the process serves a route outside both surfaces and the health probes. Draft operations must not be implemented. `tests/e2e/api-surfaces.spec.ts` checks the route separation.

Built server: `npm run build`, then `npm start`.

## Layout

```text
apps/
├── server/src/              main.ts, ServerModule, api-surfaces.ts (route tree, OpenAPI surfaces)
├── customer_api/src/        CustomerApiModule: /api/v1/customer
└── management_api/src/      ManagementApiModule: /api/v1/management
    ├── provider/            ProviderApiModule: /api/v1/management/providers
    └── platform_admin/      PlatformAdminApiModule: /api/v1/management/admin
packages/
├── shared/src/
│   ├── platform/            PlatformModule (global guard, filter, request id), app setup, bootstrap
│   ├── config/              environment validation
│   ├── health/              probes
│   ├── kernel/ http/ auth/ persistence/ security/
│   ├── outbox/              transactional outbox and in-process dispatcher
│   ├── email/               SMTP sender
│   └── generated/prisma     generated client (git-ignored)
└── modules/                 business modules, shared by both surfaces (identity)
prisma/                      schema.prisma, migrations/
tests/{unit,e2e,integration}
contracts/                   OpenAPI v1 (customer.yaml, management.yaml, shared/) and error-code registry
docker/compose.yaml          local PostgreSQL and Mailpit
constraints/TOOLCHAIN.md     pinned toolchain and selection rule
legacy/functions/            legacy Firebase-first scaffold (separate npm project; do not extend)
```

The surface modules contain only presentation wiring and surface-specific auth requirements. Surfaces never import each other, Provider and Platform Admin routes never import each other, and packages never import an app (ESLint). Domain, application and persistence code is never duplicated per surface (ADR-0006).

Toolchain and versions: `constraints/TOOLCHAIN.md`.
