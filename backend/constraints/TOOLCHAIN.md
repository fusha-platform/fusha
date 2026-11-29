# Backend toolchain (pinned 2026-11-29)

Selection rule: newest stable release that was **at least two weeks old** on 2026-11-29 (published before 2026-11-15), and compatible with the rest of the set. Exact versions are pinned in `package.json` and `package-lock.json`. Upgrade deliberately in a dedicated change.

| Tool / package                                            |                Version | Published               | Notes                                                                                                                                                     |
| --------------------------------------------------------- | ---------------------: | ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Node.js                                                   |                24.18.0 | —                       | Active LTS; verified locally. `.nvmrc`, `engines`                                                                                                         |
| npm                                                       |                11.16.0 | —                       | Verified locally. `packageManager`                                                                                                                        |
| NestJS (`common`, `core`, `platform-express`, `testing`)  |                 12.5.0 | 2026-11-12              | 12.6.x is newer than two weeks. NestJS 12 ships as ESM                                                                                                    |
| `@nestjs/swagger`                                         |                 12.1.2 | 2026-11-13              |                                                                                                                                                           |
| `@nestjs/config`                                          |                 12.1.1 | 2026-11-06              |                                                                                                                                                           |
| `@nestjs/cli`                                             |                12.0.13 | 2026-11-13              | `start:dev` only                                                                                                                                          |
| Prisma (`prisma`, `@prisma/client`, `@prisma/adapter-pg`) |    `^6.4.1` (→ 6.19.3) | —                       | Owner directive 2026-11-29 (ADR-0006): range, not an exact pin; replaces 7.10.1. URL in schema `datasource`; `prisma-client` generator; pg driver adapter |
| `pg`                                                      |                 8.23.1 | 2026-09-30              |                                                                                                                                                           |
| TypeScript                                                |                  5.9.3 | 2025-09-30              | TS 7 excluded: `ts-jest` 29.4.15 requires `<7` and `typescript-eslint` 8.72.2 requires `<6.1`                                                             |
| Jest                                                      |                 30.5.2 | 2026-09-18              | Runs with `--experimental-vm-modules` so Jest can `require()` the ESM NestJS packages natively (Node 24)                                                  |
| ts-jest                                                   |                29.4.15 | 2026-10-15              |                                                                                                                                                           |
| Supertest                                                 |                  7.3.2 | 2026-11-07              |                                                                                                                                                           |
| class-validator / class-transformer                       |         0.15.1 / 0.5.1 | 2026-02 / 2021-11       |                                                                                                                                                           |
| helmet                                                    |                  8.3.0 | 2026-07-12              |                                                                                                                                                           |
| ESLint / `@eslint/js`                                     |       10.15.0 / 10.0.1 | 2026-11-13 / 2026-02-06 | ESLint 9 is reported unsupported                                                                                                                          |
| typescript-eslint                                         |                 8.72.2 | 2026-11-09              |                                                                                                                                                           |
| Prettier                                                  |                 3.10.1 | 2026-11-12              |                                                                                                                                                           |
| `@redocly/cli`                                            |                 2.78.0 | 2026-11-12              | Contract lint                                                                                                                                             |
| `yaml`                                                    |                  2.9.1 | 2026-09-11              | Contract tests read YAML                                                                                                                                  |
| PostgreSQL image                                          | `postgres:18.6-alpine` | 2026-11-11              | `docker/compose.yaml` and CI service                                                                                                                      |

## Install scripts

npm 11 blocks dependency install scripts by default. `allowScripts` permits only `prisma` and `@prisma/engines`, which download the engines. The `@prisma/client` postinstall stays blocked: the client is generated explicitly (`npm run prisma:generate`) into `packages/shared/src/generated/prisma`. `@scarf/scarf` (analytics) and `@parcel/watcher` stay blocked; neither is needed for build or tests.

## Verified on 2026-11-29 (Windows, Node 24.18.0)

`npm run check` passed: format, Prisma validate and generate, lint, typecheck, 32 Jest tests (unit and e2e), Redocly contract lint, build. The built server started and served `/health/live`, `/api/docs`, and Problem Details for unknown paths.

**Not verified locally:** `npm run test:integration` (PostgreSQL). The Docker Desktop engine did not start on this machine. CI runs these tests against a PostgreSQL service container.

## Re-verified on 2026-11-29 after the repository restructure (ADR-0006, Windows, Node 24.18.0, Prisma 6.19.3)

Prisma validate and generate, lint, typecheck, 52 Jest tests (unit and e2e, with the foundation suite run against both API apps), Redocly contract lint, and build all passed. `npm run test:integration` passed against PostgreSQL 18.6 from `docker/compose.yaml`. Both built servers started and served `/health/live`, `/health/ready` (database reachable) and Problem Details 404s. Prettier passes on the content. On this machine, `core.autocrlf=true` checks files out with CRLF, so a local `prettier --check` without `--end-of-line auto` reports line-ending differences only; CI checks out LF.
