# Backend toolchain (pinned 2026-11-29)

Selection rule: newest stable release that was **at least two weeks old** on 2026-11-29 (published before 2026-11-15), and compatible with the rest of the set. Exact versions are pinned in `package.json` and `package-lock.json`. Upgrade deliberately in a dedicated change.

| Tool / package                                            |                Version | Published               | Notes                                                                                                                                                 |
| --------------------------------------------------------- | ---------------------: | ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Node.js                                                   |                24.18.0 | —                       | Active LTS; verified locally. `.nvmrc`, `engines`                                                                                                     |
| npm                                                       |                11.16.0 | —                       | Verified locally. `packageManager`                                                                                                                    |
| NestJS (`common`, `core`, `platform-express`, `testing`)  |                 12.5.0 | 2026-11-12              | 12.6.x is newer than two weeks. NestJS 12 ships as ESM                                                                                                |
| `@nestjs/swagger`                                         |                 12.1.2 | 2026-11-13              |                                                                                                                                                       |
| `@nestjs/config`                                          |                 12.1.1 | 2026-11-06              |                                                                                                                                                       |
| `@nestjs/cli`                                             |                12.0.13 | 2026-11-13              | `start:dev` only                                                                                                                                      |
| Prisma (`prisma`, `@prisma/client`, `@prisma/adapter-pg`) |                 7.10.1 | 2026-10-15              | npm `latest` tag points to 8.0.0-rc.36 (a release candidate), so not used. Prisma 7: `prisma.config.ts`, `prisma-client` generator, pg driver adapter |
| `pg`                                                      |                 8.23.1 | 2026-09-30              |                                                                                                                                                       |
| TypeScript                                                |                  5.9.3 | 2025-09-30              | TS 7 excluded: `ts-jest` 29.4.15 requires `<7` and `typescript-eslint` 8.72.2 requires `<6.1`                                                         |
| Jest                                                      |                 30.5.2 | 2026-09-18              | Runs with `--experimental-vm-modules` so Jest can `require()` the ESM NestJS packages natively (Node 24)                                              |
| ts-jest                                                   |                29.4.15 | 2026-10-15              |                                                                                                                                                       |
| Supertest                                                 |                  7.3.2 | 2026-11-07              |                                                                                                                                                       |
| class-validator / class-transformer                       |         0.15.1 / 0.5.1 | 2026-02 / 2021-11       |                                                                                                                                                       |
| helmet                                                    |                  8.3.0 | 2026-07-12              |                                                                                                                                                       |
| ESLint / `@eslint/js`                                     |       10.15.0 / 10.0.1 | 2026-11-13 / 2026-02-06 | ESLint 9 is reported unsupported                                                                                                                      |
| typescript-eslint                                         |                 8.72.2 | 2026-11-09              |                                                                                                                                                       |
| Prettier                                                  |                 3.10.1 | 2026-11-12              |                                                                                                                                                       |
| `@redocly/cli`                                            |                 2.78.0 | 2026-11-12              | Contract lint                                                                                                                                         |
| `yaml`                                                    |                  2.9.1 | 2026-09-11              | Contract tests read YAML                                                                                                                              |
| PostgreSQL image                                          | `postgres:18.6-alpine` | 2026-11-11              | `docker/compose.yaml` and CI service                                                                                                                  |

## Install scripts

npm 11 blocks dependency install scripts by default. `allowScripts` permits only `prisma` and `@prisma/engines`, which download the schema engine. `@scarf/scarf` (analytics) and `@parcel/watcher` stay blocked; neither is needed for build or tests.

## Verified on 2026-11-29 (Windows, Node 24.18.0)

`npm run check` passed: format, Prisma validate and generate, lint, typecheck, 32 Jest tests (unit and e2e), Redocly contract lint, build. The built server started and served `/health/live`, `/api/docs`, and Problem Details for unknown paths.

**Not verified locally:** `npm run test:integration` (PostgreSQL). The Docker Desktop engine did not start on this machine. CI runs these tests against a PostgreSQL service container.
