# Phase 1 — Foundation Report

> **Path note (2026-11-29):** this report uses the repository layout as it was when written. The layout was later reorganized into `backend/` and `mobile/` projects (ADR-0006). See the path mapping in the root `README.md`.

**Date:** 2026-11-29
**Authority:** owner authorization of 2026-11-29 (Phase 1 scope A–F)
**Branch:** `feature/backend-foundation`. Nothing committed or pushed, no branch merged or deleted.

## 1. Delivered

### A. Development environment

| Item | Result |
|---|---|
| Local versions verified | Node 24.18.0, npm 11.16.0, Flutter 3.50.1 (stable), Dart 3.14.0, Melos via `dart run melos`, Docker CLI 29.8.0, Compose v5.5.1 |
| Tool versions selected | `backend/api/TOOLCHAIN.md`: only releases at least two weeks old, with compatibility reasons |
| PostgreSQL | `docker/compose.yaml` (`postgres:18.6-alpine`, bound to 127.0.0.1, health check). `docker compose config` validated. **Started and verified locally**: PostgreSQL 18.6 container is healthy; see §3 |
| Environment conventions | `backend/api/.env.example`, documented, local-only credentials. `.env*` is git-ignored. The environment is validated at startup without echoing values, and Swagger is forbidden in production |

### B. NestJS foundation (`backend/api`)

NestJS 12 modular monolith skeleton:

- Global prefix plus URI versioning: product routes under `/api/v1`. Health probes at `/health/live` and `/health/ready`, outside the prefix.
- RFC 9457 Problem Details for every error path, including unknown paths outside `/api`, malformed JSON, validation errors, unknown fields and unexpected failures. Internals are never leaked (ADR-0005).
- Strict validation: whitelist, `forbidNonWhitelisted`, with field-level errors.
- `X-Request-Id` correlation. helmet. CORS from configuration.
- Fail-closed global authentication guard: only `@Public()` routes are reachable until the authentication contract is frozen.
- Prisma 7 with the pg driver adapter. Lazy connection, with readiness reporting database state. **No tables**: domain schemas arrive with their gates; the outbox table arrives with its first producer (DATA-10).
- Swagger at `/api/docs` (non-production).
- Module boundary README under `src/modules`. No business modules created.

### C. API contract foundation (`contracts/`)

- `openapi/v1/openapi.yaml`: shared Problem Details schema and responses, Bearer security scheme, implemented health operations, and **draft** authentication operations (sign-in, Google, refresh, sign-out, me). The drafts are marked `x-status: draft` and list their open items.
- `errors/error-codes.yaml`: the stable code registry.
- Redocly lint, with documented intentional exceptions.
- Backend contract test: implemented routes and operationIds must equal the non-draft contract operations, and no draft operation may be implemented.
- A unit test keeps the backend error codes and the registry identical.

### D. Flutter networking foundation

Placed in the existing `packages/shared_services`. No new package was created; the Phase 0 proposal of `app_network` and `fusha_api_client` packages is superseded by the owner's "no unnecessary packages" rule.

- `ApiClient` (dio): `ApiConfig` from `--dart-define=API_BASE_URL`, `/api/v1` base, `X-Request-Id`, `Accept-Language` from the active app locale, Bearer token through an `AccessTokenProvider` abstraction (no session yet).
- Every call returns `Result<T>`.
- `ApiFailureMapper` maps Problem Details to `app_core` failures and preserves the stable `code`. New failure types in `app_core`: `ForbiddenFailure`, `NotFoundFailure`, `ConflictFailure`, `RateLimitedFailure`.
- Both apps register `ApiConfig` and `ApiClient` in `get_it`. No feature uses them yet.

### E. Localization and theme foundation

- `ThemePreferenceCubit` (system/light/dark, persisted; the existing `AppThemeMode` now maps to `ThemeMode`).
- `LocalePreferenceCubit`: only locales the app ships, persisted, default Arabic as before.
- Both apps now take `locale` and `themeMode` from these cubits. Preferences are restored before the first frame.
- Existing behavior is unchanged by default: Arabic, RTL, system theme.
- Saudi Arabic and Hebrew were **not** added. They need their own authored translations, and Hebrew also needs a Hebrew font.
- `tool/check_ui_text.dart` checks ARB key completeness per locale (a region file must define every key itself), `@@locale` correctness, and no emoji in UI sources or ARB files. It runs in Flutter CI.

### F. Authentication foundation

The fail-closed guard and the draft authentication contract are in place. No identity tables, token issuance or session endpoints were built: the web cookie configuration must be finalized before the auth contract is frozen (ADR-0004), and the AUTH schema items remain open.

### CI

- New `.github/workflows/backend-api-ci.yaml`: runs `npm run check`, then integration tests against a `postgres:18.6-alpine` service.
- `ci.yaml`: PR checks for any target branch, plus the UI text check.
- The existing `backend-ci.yaml` (for `backend/functions`) is unchanged.

## 2. Verification (run locally on 2026-11-29)

| Check | Result |
|---|---|
| `backend/api`: `npm run check` (format, Prisma validate and generate, ESLint, typecheck, Jest, Redocly, build) | **Passed**, exit 0. 32 tests |
| Built server smoke test | `/health/live` 200; `/health/ready` 503 Problem Details (no database, as expected); `/api/docs` 200; unknown path → 404 Problem Details |
| `melos run analyze_dart` / `analyze_flutter` | **Passed** (no issues in any package) |
| `melos run test_dart` / `test_flutter` | **Passed** (app_core 17, shared_services 24, each app 3, existing design_system and firebase_backend suites) |
| `dart run tool/check_ui_text.dart` | **Passed**; also confirmed to fail on an injected missing key and an injected emoji (file restored afterwards) |
| `npm run test:integration` (PostgreSQL) | **Passed**: 1 test suite, 2 tests; verified against the local PostgreSQL 18.6 container |
| GitHub Actions | **Not run**: nothing was pushed |

## 3. Environment status and remaining blockers

| Item | Why it blocks | Independent work done anyway |
|---|---|---|
| **Resolved: local Docker and PostgreSQL environment.** WSL 2 and Docker Engine are available; Docker Compose v5.5.1 successfully started the `postgres:18.6-alpine` container. The container reached healthy status, and PostgreSQL integration tests passed locally. | No longer blocks local database integration testing. | Verified: Docker Server 29.8.0, Compose v5.5.1, healthy PostgreSQL container, and `npm run test:integration` passed (1 suite, 2 tests). |
| Web refresh-cookie, CSRF, SameSite and domain configuration (depends on hosting) | Auth contract cannot be frozen, so no auth endpoints or dashboard sign-in yet | Draft contract, fail-closed guard, `AccessTokenProvider` seam |
| A9 — port of `feature/management-dashboard-auth-session` | Scheduled before the dashboard auth task, which waits for the frozen auth contract | Branch untouched |
| Saudi Arabic and Hebrew authored translations, plus a Hebrew font asset | Locales cannot be added without them | Completeness check enforces per-locale files; the locale cubit accepts only shipped locales |
| A3 Organization mapping; AUTH-01..06/11; PROV-01/05 | Block Phase 2 (Identity & Providers) | None needed in Phase 1 |

## 4. Deviations from the Phase 0 blueprint (intentional)

| Blueprint | Actual | Reason |
|---|---|---|
| New packages `app_network` and `fusha_api_client` (docs 06, 13) | Networking in `shared_services`; no generated client | Owner rule: no unnecessary packages. No frozen product operation exists to generate from |
| `api` + `worker` processes, outbox table (doc 04 §9) | HTTP process only; no outbox table | No business events exist yet; DATA-10 open |
| MinIO and Mailpit in Compose (doc 13 §3) | PostgreSQL only | Not needed until uploads and email exist |
| Prism mock server (doc 07 §6) | Not added | No non-draft product operation to mock yet |
| Design-system RTL fixes DS-04/DS-05 | Not done | UI changes need the `flutter-modern-ui` Verify step with rendered screenshots; scheduled as a separate UI task |

## 5. Decision-register effects

- P0-OD-19 (Jest compatibility): resolved. Jest 30 + ts-jest with `--experimental-vm-modules` runs the ESM NestJS 12 packages.
- P0-OD-40 (npm or pnpm): npm, consistent with the repository.
- OPS-01 (successor): toolchain pinned and recorded in `backend/api/TOOLCHAIN.md`.

These are implementation outcomes within approved decisions, not new product decisions.
