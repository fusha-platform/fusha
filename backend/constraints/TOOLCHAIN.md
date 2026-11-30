# Backend toolchain (pinned 2026-11-29)

Selection rule: newest stable release that was **at least two weeks old** on 2026-11-29 (published before 2026-11-15), and compatible with the rest of the set. Exact versions are pinned in `package.json` and `package-lock.json`. Upgrade deliberately in a dedicated change.

| Tool / package                                            |                   Version | Published               | Notes                                                                                                                                                                                                     |
| --------------------------------------------------------- | ------------------------: | ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Node.js                                                   |                   24.18.0 | —                       | Active LTS; verified locally. `.nvmrc`, `engines`                                                                                                                                                         |
| npm                                                       |                   11.16.0 | —                       | Verified locally. `packageManager`                                                                                                                                                                        |
| NestJS (`common`, `core`, `platform-express`, `testing`)  |                    12.5.0 | 2026-11-12              | 12.6.x is newer than two weeks. NestJS 12 ships as ESM                                                                                                                                                    |
| `@nestjs/swagger`                                         |                    12.1.2 | 2026-11-13              |                                                                                                                                                                                                           |
| `@nestjs/config`                                          |                    12.1.1 | 2026-11-06              |                                                                                                                                                                                                           |
| `@nestjs/cli`                                             |                   12.0.13 | 2026-11-13              | `start:dev` only                                                                                                                                                                                          |
| Prisma (`prisma`, `@prisma/client`, `@prisma/adapter-pg`) |       `^6.4.1` (→ 6.19.3) | —                       | Owner directive 2026-11-29 (ADR-0006): range, not an exact pin; replaces 7.10.1. URL in schema `datasource`; `prisma-client` generator; pg driver adapter. `deepmerge-ts` overridden to 8.0.2 (see below) |
| `pg`                                                      |                    8.23.1 | 2026-09-30              |                                                                                                                                                                                                           |
| TypeScript                                                |                     5.9.3 | 2025-09-30              | TS 7 excluded: `ts-jest` 29.4.15 requires `<7` and `typescript-eslint` 8.72.2 requires `<6.1`                                                                                                             |
| Jest                                                      |                    30.5.2 | 2026-09-18              | Runs with `--experimental-vm-modules` so Jest can `require()` the ESM NestJS packages natively (Node 24)                                                                                                  |
| ts-jest                                                   |                   29.4.15 | 2026-10-15              |                                                                                                                                                                                                           |
| Supertest                                                 |                     7.3.2 | 2026-11-07              |                                                                                                                                                                                                           |
| class-validator / class-transformer                       |            0.15.1 / 0.5.1 | 2026-02 / 2021-11       |                                                                                                                                                                                                           |
| helmet                                                    |                     8.3.0 | 2026-07-12              |                                                                                                                                                                                                           |
| ESLint / `@eslint/js`                                     |          10.15.0 / 10.0.1 | 2026-11-13 / 2026-02-06 | ESLint 9 is reported unsupported                                                                                                                                                                          |
| typescript-eslint                                         |                    8.72.2 | 2026-11-09              |                                                                                                                                                                                                           |
| Prettier                                                  |                    3.10.1 | 2026-11-12              |                                                                                                                                                                                                           |
| `@redocly/cli`                                            |                    2.78.0 | 2026-11-12              | Contract lint                                                                                                                                                                                             |
| `yaml`                                                    |                     2.9.1 | 2026-09-11              | Contract tests read YAML                                                                                                                                                                                  |
| PostgreSQL image                                          |    `postgres:18.6-alpine` | 2026-11-11              | `docker/compose.yaml` and CI service                                                                                                                                                                      |
| nodemailer                                                |                    10.5.0 | 2026-11-10              | Added 2026-11-30 for SMTP delivery of authentication email (D-A7). Ships its own types. 10.6.x is newer than two weeks                                                                                    |
| Mailpit image                                             | `axllent/mailpit:v1.33.1` | 2026-11-07              | Added 2026-11-30. Local and CI SMTP sink. v1.34.0 is newer than two weeks                                                                                                                                 |

## Install scripts

npm 11 blocks dependency install scripts by default. `allowScripts` permits only `prisma` and `@prisma/engines`, which download the engines. The `@prisma/client` postinstall stays blocked: the client is generated explicitly (`npm run prisma:generate`) into `packages/shared/src/generated/prisma`. `@scarf/scarf` (analytics) and `@parcel/watcher` stay blocked; neither is needed for build or tests.

## Security override: `deepmerge-ts` 8.0.2 (GHSA-ggr8-5vv4-36mx)

```json
"overrides": { "@prisma/config": { "deepmerge-ts": "8.0.2" } }
```

**Why.** `@prisma/config` 6.19.3, which `prisma` 6.19.3 depends on, pins `deepmerge-ts` 7.1.5. Versions below 8.0.0 are affected by GHSA-ggr8-5vv4-36mx (high; stack exhaustion when merging recursive object graphs), and 8.0.0 is the first patched version. No Prisma 6 release ships the fix: 6.19.3 (2026-04-01) is the last 6.x, and the fix came on 2026-08-16. Prisma 7 uses 8.0.2, but a major Prisma change is out of scope (owner decision, ADR-0006 §5).

**Exposure without the override.** The Prisma CLI config loader is the only caller: it passes `deepmerge` to c12 as its `merger` while reading our own trusted `prisma.config.ts`. The API process never loads it. It is still installed in production trees (`npm ci --omit=dev`), because `prisma` is an optional peer of `@prisma/client`.

**Compatibility.** 8.0.2 is outside the exact version `@prisma/config` declares. The 8.0 breaking changes (deep merging of Map values, two type renames, `deepmergeInto` no longer mutating its input) do not reach Prisma's single `deepmerge` call on a Map-free config object. The override is scoped to `@prisma/config` and pinned exactly. The lockfile changed only the `deepmerge-ts` entry.

**Verification (2026-11-29, Windows, Node 24.18.0).**

- Prisma's `loadConfigFromFile` returns identical results with 7.1.5 and 8.0.2: no error, schema `prisma/schema.prisma`, migrations `prisma/migrations`.
- `prisma validate`, `prisma generate` and `prisma migrate status` succeed.
- After a clean `npm ci`, these all pass: Prettier, lint, typecheck, 54 Jest unit and e2e tests, Redocly contract lint, build, 2 integration tests against PostgreSQL 18.6, and the built server (`/health/live` and `/health/ready`).
- `npm audit`: 27 findings (24 moderate, 3 high: `@prisma/config`, `effect`, `prisma`), with `deepmerge-ts` no longer reported. Before the override there were 28 findings (4 high).

**Remove the override when** Prisma moves to a version whose `@prisma/config` depends on `deepmerge-ts` ≥ 8.0.0, or if it stops resolving cleanly. While it is in place, re-run the verification above on every Prisma change.

**Not overridden (owner decision):** GHSA-7589-6fvf-x4pw (`effect` ≤ 3.22.0, ReDoS), also through `@prisma/config` 6.19.3 (`effect` 3.21.0) and also present with Prisma 7.10.1. It remains visible in `npm audit`.

## Verified on 2026-11-29 (Windows, Node 24.18.0)

`npm run check` passed: format, Prisma validate and generate, lint, typecheck, 32 Jest tests (unit and e2e), Redocly contract lint, build. The built server started and served `/health/live`, `/api/docs`, and Problem Details for unknown paths.

**Not verified locally:** `npm run test:integration` (PostgreSQL). The Docker Desktop engine did not start on this machine. CI runs these tests against a PostgreSQL service container.

## Re-verified on 2026-11-29 after the repository restructure (ADR-0006, Windows, Node 24.18.0, Prisma 6.19.3)

Prisma validate and generate, lint, typecheck, 52 Jest tests (unit and e2e, with the foundation suite run against both API apps), Redocly contract lint, and build all passed. `npm run test:integration` passed against PostgreSQL 18.6 from `docker/compose.yaml`. Both built servers started and served `/health/live`, `/health/ready` (database reachable) and Problem Details 404s. Prettier passes on the content. On this machine, `core.autocrlf=true` checks files out with CRLF, so a local `prettier --check` without `--end-of-line auto` reports line-ending differences only; CI checks out LF.
