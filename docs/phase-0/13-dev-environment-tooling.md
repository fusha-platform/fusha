# 13 — Development Environment and Tooling Plan

**Related:** [04 Backend](04-target-backend-architecture.md) · [12 Parallel Development](12-parallel-development-plan.md) · [17 Readiness](17-phase-1-readiness-checklist.md)

Nothing here was installed, started or configured in Phase 0.

---

## 1. Toolchain pinning [REC]

The repository already practices exact pinning (`backend/functions/TOOLCHAIN.md`, CI Flutter `3.50.1`, Melos `8.10.1`). The new backend follows the same rule: **versions are chosen and verified at the start of Phase 1, then pinned exactly** (successor of `OPS-01`). This document intentionally does not invent version numbers it could not verify.

| Tool | Selection rule |
|---|---|
| Node.js | Current Active LTS at Phase 1 start that NestJS, Prisma and Jest all support; recorded in `.nvmrc` and `engines` |
| Package manager | npm (consistent with existing backend) pinned via `packageManager`; alternative pnpm is `P0-OD-40` |
| NestJS | Current stable major; `@nestjs/swagger`, `@nestjs/schedule`, `@nestjs/config`, `@nestjs/throttler` matching versions |
| Prisma | Current stable major; verify multi-schema and multi-file schema support (`P0-OD-03`) and interactive transaction + raw `FOR UPDATE` usage |
| PostgreSQL | Current stable major supported by the chosen Prisma and the target managed provider |
| TypeScript | Current stable; keep the strict flags already used in `backend/functions/tsconfig.json` |
| Jest + Supertest | Verify ESM/TS transform choice (ts-jest vs SWC) works with NestJS decorators and Prisma client (`P0-OD-19`) |
| Flutter | Stay on `3.50.1` until a deliberate upgrade PR |
| openapi-generator | Pinned Docker image tag |
| Spectral, oasdiff, Prism | Pinned Docker image tags |

## 2. Repository additions (Phase 1, proposed)

```text
backend/api/                 NestJS workspace (independent lockfile)
contracts/openapi/v1/        OpenAPI source of truth
contracts/errors/            error-code registry (YAML)
docker/compose.yaml          local stack
docker/.env.example          documented defaults, no secrets
packages/app_network/        dio, interceptors, error mapping
packages/fusha_api_client/   generated client
tool/                        scripts: generate client, l10n checks, emoji/directional checks
docs/adr/                    architecture decision records (ADR-0001 supersedes Firebase-first)
CLAUDE.md, .claude/rules/    from drafts after approval
DESIGN.md                    from draft after approval
CODEOWNERS
```

## 3. Docker Compose (local) [REC]

| Service | Purpose | Notes |
|---|---|---|
| `postgres` | Primary database | Named volume; init script creates `fusha_app` (DML) and `fusha_migrator` (DDL) roles |
| `minio` + `minio-init` | S3-compatible storage | Creates `public-media`, `private-documents`, `quarantine` buckets locally (names provisional, `DATA-05`) |
| `mailpit` | Captures verification/reset emails | Web UI for developers |
| `api` | NestJS HTTP | Hot reload in dev profile |
| `worker` | Outbox dispatcher + jobs | Same image, different command |
| `prism` (profile `mock`) | Mock API from contract | For client streams |
| `swagger-ui` | Optional | Non-production only |

Profiles: `core` (postgres, minio, mailpit), `backend` (+ api, worker), `mock` (prism). Flutter apps run on the host and point at `http://localhost:<port>/api/v1` (Android emulator via `10.0.2.2`).

FCM has no local emulator; push in development uses a dedicated Firebase **development** project with credentials supplied through local environment files (never committed). Until P5, push is not needed.

## 4. Environments [REC]

| Environment | Purpose | Data |
|---|---|---|
| local | Developer machines | Seeded fake data |
| ci | Ephemeral containers | Per-run |
| dev / staging | Shared integration | Synthetic data; staging mirrors production config |
| production | Live | Real data; deploy only via approved release [APPROVED §20.2 principle] |

Hosting provider, regions and data residency are `OPS-05` / `DATA-09` / `P0-OD-22` [OPEN].

## 5. CI changes (Phase 1) [REC]

| Workflow | Change |
|---|---|
| `ci.yaml` (Flutter) | Trigger on PRs to any branch; add l10n completeness, emoji/directional-API checks, generated-client freshness |
| `backend-api-ci.yaml` (new) | Path filter `backend/api/**`, `contracts/**`; PostgreSQL service container; steps in [12](12-parallel-development-plan.md) §7 |
| `contracts-ci.yaml` (new) | Spectral, oasdiff, example validation, registry parity |
| `backend-ci.yaml` (existing) | Kept until `backend/functions` retirement (`P0-OD-02`), then removed |
| Security | Secret scanning, dependency audit (Dependabot or equivalent) |

Deployment workflows are out of scope until hosting decisions are made.

## 6. Developer workflow

1. `docker compose --profile core --profile backend up`
2. `npm run prisma:migrate:dev` inside `backend/api`
3. `npm run start:dev` (or the compose `api` service)
4. `dart run melos bootstrap`; `flutter run` with `--dart-define=API_BASE_URL=…`
5. Client-only work: `docker compose --profile mock up`

## 7. Quality tooling

| Area | Tool |
|---|---|
| Backend lint | ESLint + typescript-eslint (existing config ported), module boundary rule (`P0-OD-15`) |
| Backend format | Prettier (existing config ported) |
| Flutter lint | `flutter_lints` + project rules (`avoid_print`, prefer directional APIs via custom check) |
| Commit hygiene | Conventional Commits (already used) |
| API docs | Swagger UI from the approved spec |
