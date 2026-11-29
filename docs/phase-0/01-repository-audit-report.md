# 01 — Repository Audit Report

**Related:** [02 Assessment](02-current-architecture-assessment.md) · [03 Firebase Inventory](03-firebase-dependency-inventory.md) · [16 Open Decisions](16-open-decisions-register.md)

All statements in this document are **[FACT]** unless labelled otherwise. Method: read-only inspection (`git status/log/branch/diff/show`, file reads, `grep`). No build, test, `pub get`, `npm install` or container command was run, so build/test pass status is **unverified** in this audit.

---

## 1. Git state

| Item | Finding |
|---|---|
| Current branch | `feature/backend-foundation`, up to date with origin, clean working tree |
| HEAD | `b82a682 chore(backend): establish backend foundation` |
| Default branch | `main` at `157f47e` (Backend Documentation Review Report) |
| Branch delta vs `main` | 1 commit: adds `backend/functions` scaffold and `.github/workflows/backend-ci.yaml` (20 files) |
| Other local/remote branches | `chore/backend-foundation` (merged via PR #1), `feature/management-dashboard-auth-session` (**unmerged**, 2 commits) |
| Tracked files | 282 |
| Ignored but present locally | `.idea/`, `*.iml`, `build/`, `.dart_tool/`, `backend/functions/lib/` (compiled output), iOS `ephemeral/`, `android/local.properties` — none tracked |
| Empty directory | `infrastructure/` (empty, untracked) |

### 1.1 Unmerged branch `feature/management-dashboard-auth-session`

| Commit | Content |
|---|---|
| `e85f0aa` | `FirebaseAuthRepository` (email/password, Google popup, explicit Google linking, sign-out), `AuthRepository` interface, `AuthenticatedUser`, `AuthorizationContext`, `ProviderMembership`, `AuthorizationRepository` (interface only, explicitly "implement only when the backend API contract is approved"), `SessionCubit` + sealed `SessionState`, DI registration, 3 cubit tests; adds `firebase_core` and `firebase_auth` to the dashboard |
| `0ce91a0` | CI runs on feature branches |

Assessment: the domain/presentation pieces (interfaces, entities, `SessionCubit`) are reusable; the Firebase data layer is superseded by backend-managed auth. See [03](03-firebase-dependency-inventory.md) item FB-14 and [06](06-flutter-integration-blueprint.md) §4.

## 2. Workspace layout

```text
fusha/
├── pubspec.yaml               Dart workspace (pub workspaces) + Melos scripts
├── apps/
│   ├── customer_mobile/       Flutter (Android, iOS)
│   └── management_dashboard/  Flutter Web
├── packages/
│   ├── app_core/              pure Dart: Result, Failure hierarchy
│   ├── design_system/         Flutter: tokens, theme, 9 component families
│   ├── firebase_backend/      Flutter: Firebase init/instances/error mapper
│   ├── shared_models/         pure Dart: empty (documented boundaries)
│   ├── shared_services/       Flutter: empty (documented boundaries)
│   └── shared_widgets/        Flutter: empty (documented boundaries)
├── backend/functions/         Node 22 / TS 5.9 Cloud Functions Gen 2 scaffold
├── docs/product/PRD.md
├── docs/backend/*.md          6 backend design documents
└── .github/workflows/         ci.yaml (Flutter), backend-ci.yaml (Node)
```

Root `pubspec.yaml`: SDK `^3.12.2`, `melos ^8.2.2`, workspace lists all 2 apps + 6 packages. CI pins Flutter `3.50.1` and Melos `8.10.1`. Melos scripts: `analyze_dart`, `analyze_flutter`, `test_dart`, `test_flutter`, `format`.

## 3. Applications

| Aspect | `customer_mobile` | `management_dashboard` |
|---|---|---|
| Platforms present | `android/`, `ios/` | `web/` |
| Dependencies | `design_system`, `app_core`, `material_ui ^1.11.1`, `flutter_bloc ^9.1.1`, `go_router ^18.1.4`, `get_it ^9.3.0`, `intl ^0.20.3`, `flutter_localizations` | identical |
| Firebase dependency | none | none (on this branch; the unmerged branch adds `firebase_core`, `firebase_auth`) |
| Entry | `main.dart` → `configureDependencies()` → `FushaCustomerApp` | same pattern → `FushaManagementDashboardApp` |
| DI | `get_it`; registers only `AppRouter` | `get_it`; registers only `DashboardRouter` |
| Routing | `go_router`, single route `/` → `HomePage` | single route `/` → `FoundationPage` |
| State management | `flutter_bloc` declared, no Cubit/BLoC on this branch | same (unmerged branch adds `SessionCubit`) |
| Features | `features/home/presentation/pages/home_page.dart` (placeholder) | `features/foundation/...` (placeholder) |
| Localization | `gen-l10n`, `app_en.arb` template + `app_ar.arb`, 3 keys | same, 3 keys |
| Default locale | hard-coded `Locale('ar')` | hard-coded `Locale('ar')` |
| Theme | `AppTheme.light/dark(locale)`, `ThemeMode.system` | same |
| Tests | 1 widget test (Arabic strings render) | 1 widget test |
| Analysis | `flutter_lints` defaults | same |

Note: the apps use `package:material_ui/material_ui.dart` instead of `package:flutter/material.dart` (commit `98daa8d chore: migrate to Flutter 3.50 material UI`).

## 4. Shared packages

| Package | Type | Content | Tests |
|---|---|---|---|
| `app_core` | pure Dart | `Result<T>` (sealed: `Success`, `Failed`; `fold/map/flatMap`), `Failure` base + `CacheFailure`, `NetworkFailure`, `ServerFailure`, `UnauthorizedFailure`, `UnknownFailure`, `ValidationFailure` | 2 files |
| `design_system` | Flutter | Foundations (colors, color scheme, spacing, radius, shadows, typography, motion), `AppTheme`, `AppThemeMode` enum, `AppColorsExtension`, responsive breakpoints; components: badges, bottom sheets, buttons, cards, chips, dialogs, loading, navigation, text fields (~3,000 lines); fonts IBM Plex Sans Arabic + Inter | 11 files |
| `firebase_backend` | Flutter | `FirebaseInitializer`, `FirebaseInstances` (Auth, Firestore, Storage, Messaging), `FirebaseFailureMapper` | 1 file |
| `shared_models` | pure Dart | Empty library with boundary rules | none |
| `shared_services` | Flutter | Empty | none |
| `shared_widgets` | Flutter | Empty | none |

Detailed design-system audit: [10](10-design-system-ui-skills-plan.md) §2.

## 5. Backend

`backend/functions` (on this branch only):

| Item | Finding |
|---|---|
| Runtime | Node `22.23.4` (`.nvmrc`), `npm@10.9.2`, ESM (`"type": "module"`) |
| Dependencies | `firebase-admin 14.5.1`, `firebase-functions 7.4.0` |
| Dev | TypeScript 5.9.3 (strict, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`), ESLint 9 + typescript-eslint, Prettier, **Vitest 5.1.2**, `firebase-tools 15.37.0` |
| Source | `src/index.ts` exports nothing; `infrastructure/firebase/admin-app.ts` (lazy Admin init); `shared/kernel/result.ts`, `shared/kernel/application-error.ts` (categories `request` / `business` / `operational`) |
| Tests | 2 Vitest unit tests (kernel) |
| Docs | `ARCHITECTURE.md`, `TOOLCHAIN.md`, `src/modules/README.md` |
| Firebase CLI config | none (`firebase.json`, `.firebaserc`, rules, indexes absent — intentionally, per OPEN_DECISIONS §15) |

No NestJS, PostgreSQL, Prisma, Docker or OpenAPI artifact exists anywhere in the repository.

## 6. Documentation

| Document | Lines | Status declared in file | Platform assumption |
|---|---:|---|---|
| `docs/product/PRD.md` | 668 | v1.0 Initial Draft | Mentions Firestore Security Rules (§10.7) |
| `docs/backend/BACKEND_ARCHITECTURE.md` | 2,910 | Proposed Architecture | Firebase-first: Functions Gen 2, Firestore, Firebase Auth, Cloud Storage, App Check |
| `docs/backend/DATA_MODEL.md` | 1,951 | Updated Draft; schema not frozen | Firestore collections |
| `docs/backend/OPEN_DECISIONS.md` | 422 | Consolidated register; many review batches accepted 2026-11-26 | Firebase-first (§12, §15) |
| `docs/backend/SECURITY_RULES.md` | 302 | Draft design; not deployable | Firestore/Storage Rules |
| `docs/backend/API_CONTRACTS.md` | 385 | Draft catalogue; wire contracts not frozen | Callable Functions default |
| `docs/backend/FINAL_REVIEW_REPORT.md` | 171 | Review report | Firebase-first |

Documentation hygiene findings:

- `FINAL_REVIEW_REPORT.md` §5 lists a companion `README_AR.md`; **the file does not exist** in any branch.
- `PRD.md` has two sections numbered `10.7`.
- `OPEN_DECISIONS.md` section order is 12, 14, 15, 13; section 12 contains a duplicated bullet ("Attendance finalization and participant NoShow do not release confirmed capacity").
- `DATA_MODEL.md` §5.3 ProviderApplication statuses omit `Withdrawn`, which `OPEN_DECISIONS.md` §3.1 item 8 accepts as a distinct outcome (`CF-04`).
- PRD §12.5 and §14 Q13 leave languages open; the Phase 0 brief now fixes four locales.

## 7. Claude Code configuration

- No `CLAUDE.md` at any level of the repository.
- No `.claude/` directory in the repository.
- The `flutter-modern-ui` plugin (v1.8.0, marketplace `flutter-ui-skills`) is installed at user level, providing skills `flutter-design-system`, `flutter-motion`, `flutter-ui-verify` and agent `flutter-ui-reviewer`. It expects a project-root `DESIGN.md`, which does not exist.

## 8. CI/CD

| Workflow | Trigger | Jobs |
|---|---|---|
| `ci.yaml` (Flutter) | push/PR to `main` on Flutter paths; manual | Flutter 3.50.1, Melos bootstrap, analyze Dart + Flutter, test Dart + Flutter |
| `backend-ci.yaml` | push/PR to `main` on `backend/functions/**`; manual | Node from `.nvmrc`, `npm ci`, `npm run check` (format, lint, typecheck, test, build) |

Gaps: no PR checks for non-`main` targets on this branch; no l10n completeness check, no golden/visual tests, no contract checks, no deployment workflows, no secret scanning, no dependency audit.

## 9. Firebase configuration

No `firebase.json`, `.firebaserc`, `google-services.json`, `GoogleService-Info.plist`, `firebase_options.dart`, Firestore/Storage rules or index files exist. Android/iOS projects contain no Firebase Gradle plugin. Full inventory: [03](03-firebase-dependency-inventory.md).

## 10. Tests

| Location | Framework | Count |
|---|---|---|
| `packages/app_core/test` | `package:test` | 2 files |
| `packages/design_system/test/components` | `flutter_test` | 11 files |
| `packages/firebase_backend/test` | `flutter_test` | 1 file |
| `apps/*/test` | `flutter_test` | 1 file each |
| `backend/functions/test` | Vitest | 2 files |

Pass/fail status was not executed in this audit (**unverified**).

## 11. Secrets and sensitive files

No credentials, keystores, `.env` files or service-account files are tracked. `.gitignore` covers `.env*`, keystores and `local.properties`.
