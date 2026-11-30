# Fusha

Fusha (فُسحة) is an experiences, activities, discovery and booking marketplace with community features. Project instructions: `CLAUDE.md`. Decisions: `docs/adr/`.

## Repository layout

The repository holds two self-contained projects. Each can later move to its own repository without structural changes (ADR-0006).

```text
fusha/
├── .claude/              Claude Code rules (repository-wide)
├── .github/workflows/    CI: backend-api-ci.yaml, backend-ci.yaml (legacy functions), ci.yaml (Flutter)
├── backend/              NestJS modular monolith (one npm project)
│   ├── apps/server/             the single process (entry point, route tree)
│   ├── apps/customer_api/       Customer API surface, /api/v1/customer
│   ├── apps/management_api/     Management API surface, /api/v1/management (provider/, platform_admin/)
│   ├── packages/shared/         shared platform, config, http, auth, persistence, health
│   ├── packages/modules/        business modules (shared by both apps)
│   ├── prisma/  tests/  contracts/  docker/  constraints/
│   └── legacy/functions/        legacy Firebase-first scaffold (do not extend)
├── frontend/             Flutter pub workspace (Melos config in pubspec.yaml)
│   ├── apps/customer_app/  apps/management_dashboard/
│   ├── packages/app_core/ design_system/ shared_models/ shared_services/ shared_widgets/
│   ├── tools/check_ui_text.dart
│   └── DESIGN.md
└── docs/                 product, backend domain rules, ADRs, phase reports
```

- Backend: see `backend/README.md`. Run commands from `backend/`.
- Flutter: see `frontend/README.md`. Run commands from `frontend/`.

## Path mapping (before → after the 2026-11-29 restructure)

Phase 0 and Phase 1 reports keep the paths they were written with. Read them with this mapping. On 2026-11-30 `mobile/` was renamed `frontend/` and `mobile/apps/customer_mobile` became `frontend/apps/customer_app` (the Dart package name is unchanged); the table shows current paths.

| Before | After |
|---|---|
| `backend/api/src/main.ts` | `backend/apps/server/src/main.ts` |
| `backend/api/src/app.module.ts` (`AppModule`) | `backend/packages/shared/src/platform/platform.module.ts` (`PlatformModule`) |
| `backend/api/src/app.setup.ts` | `backend/packages/shared/src/platform/app.setup.ts` |
| `backend/api/src/{config,health}` | `backend/packages/shared/src/{config,health}` |
| `backend/api/src/shared/{auth,http,kernel,persistence}` | `backend/packages/shared/src/{auth,http,kernel,persistence}` |
| `backend/api/src/modules/` | `backend/packages/modules/` |
| `backend/api/src/generated/prisma` | `backend/packages/shared/src/generated/prisma` |
| `backend/api/test/` | `backend/tests/` |
| `backend/api/prisma/` | `backend/prisma/` |
| `backend/api/TOOLCHAIN.md` | `backend/constraints/TOOLCHAIN.md` |
| `backend/api/*` (package.json, tsconfig, jest, eslint, nest-cli, .env.example, ...) | `backend/*` |
| `backend/functions/` | `backend/legacy/functions/` |
| `contracts/` | `backend/contracts/` |
| `contracts/openapi/v1/openapi.yaml` | `backend/contracts/openapi/v1/customer.yaml` and `management.yaml`, with shared parts in `shared/` |
| `docker/compose.yaml` | `backend/docker/compose.yaml` |
| `apps/*` | `frontend/apps/*` (`customer_mobile` is now `customer_app`) |
| `packages/*` | `frontend/packages/*` |
| `pubspec.yaml`, `pubspec.lock` (workspace and Melos) | `frontend/pubspec.yaml`, `frontend/pubspec.lock` |
| `tool/check_ui_text.dart` | `frontend/tools/check_ui_text.dart` |
| `DESIGN.md` | `frontend/DESIGN.md` |
