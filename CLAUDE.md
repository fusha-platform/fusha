# Fusha — Project Instructions

Fusha (فُسحة) is an **experiences, activities, discovery and booking marketplace with community features**. It launches in Palestine and expands to more markets. It is **not** an LMS or a course/school management system.

## Approved stack (do not reopen)

- Backend: TypeScript, NestJS modular monolith, REST under `/api/v1`, PostgreSQL, Prisma, OpenAPI, Docker, Jest + Supertest. No microservices. Workspace: `backend/` (one npm project, one process: `backend/apps/server` mounts the Customer API at `/api/v1/customer` and the Management API at `/api/v1/management`, over shared code in `backend/packages`; ADR-0006). See `docs/adr/0001-nestjs-postgresql-platform.md`.
- Authentication and authorization are managed by the backend (`docs/adr/0004-authentication-token-storage.md`). API errors use RFC 9457 Problem Details with a stable `code`, and there is no success envelope (`docs/adr/0005-api-error-and-response-conventions.md`).
- Firebase is used **only** for Firebase Cloud Messaging. Never use it for auth, database, storage, functions or business logic.
- Clients are two separate applications:
  - **Customer Mobile** (`frontend/apps/customer_app`; Dart package name `customer_mobile`).
  - **Management Dashboard** web application (`frontend/apps/management_dashboard`). It delivers two **independent** dashboards, the **Provider Dashboard** and the **Platform Admin Dashboard**. They have separate routes, shells, permissions and responsibilities, and are never one combined dashboard (`docs/adr/0002-dashboard-application-structure.md`).
- Flutter conventions: Clean Architecture, feature-first, BLoC/Cubit, route_navigator (SDK), get_it, shared `design_system`.

## Repository map

The repository holds two self-contained projects, `backend/` and `frontend/`, so each can later move to its own repository. Run backend commands from `backend/` and Flutter commands from `frontend/`.

Existing:
- `backend/` (NestJS modular monolith, one npm project):
  - `apps/server`: the single entry point (`main.ts`, `ServerModule`, route tree in `api-surfaces.ts`).
  - `apps/customer_api` (Customer Mobile, `/api/v1/customer`) and `apps/management_api` (Management Dashboard, `/api/v1/management`, with separate `provider` and `platform_admin` route modules): API surface modules. They never import each other (ESLint-enforced).
  - `packages/shared` (config, kernel, http, auth, persistence incl. the Prisma service, outbox and its in-process dispatcher, SMTP email, health, the shared HTTP platform and bootstrap); `packages/modules` (business modules: `identity` (authentication, platform roles, account administration), `providers` (organizations, memberships, branches, provider applications), `audit`; ADR-0007).
  - `prisma/` (schema and committed migrations), `tests/` (unit, e2e, integration), `contracts/` (OpenAPI `customer.yaml` and `management.yaml` with shared parts in `shared/`, error-code registry), `docker/compose.yaml` (local PostgreSQL and Mailpit), `postman/` (Postman collection generated from the contract by `tools/postman`), `constraints/TOOLCHAIN.md` (pinned toolchain).
  - `legacy/functions` (legacy Firebase-first scaffold; do not extend).
- `frontend/` (Flutter pub workspace; Melos config lives in `frontend/pubspec.yaml`):
  - `apps/customer_app`, `apps/management_dashboard`
  - `packages/app_core` (Result, Failure), `design_system`, `shared_services` (REST `ApiClient`, theme and locale preference cubits), `shared_models`, `shared_widgets`. Firebase packages reach the apps only transitively through the SDK; FCM (through `firebase_cluster`) is added when the notifications domain is scheduled, and Firebase Auth, Firestore and Storage are never used
  - `sdk/`: the shared Flutter SDK (see "Flutter shared SDK" below)
  - `frontend/DESIGN.md` (design-system contract)

Planned, not yet created: a generated Dart API client (now unblocked by the frozen Management auth contract), client session/token storage, business modules other than `identity`, `providers` and `audit`. Check that a path exists before referring to it.

## Non-negotiable rules

1. Booking, capacity, authentication and authorization are **server-authoritative**. Clients never compute or set booking status, capacity, roles or permissions.
2. Preserve all approved domain rules: `docs/backend/DATA_MODEL.md`, `docs/backend/OPEN_DECISIONS.md` (accepted principles and §16), and `docs/backend/BACKEND_ARCHITECTURE.md` §4 and §8–§11. Do not simplify or redesign booking, capacity, reservation, attendance, check-in or NoShow rules.
3. Identity safeguards (`docs/adr/0003-identity-authorization-safeguards.md`):
   - Platform roles, provider membership and account status are separate.
   - Account states are Active, Suspended and Disabled.
   - Protect the last Super Admin.
   - Separation of duties; delegation authority ceiling; independent prior approval for sensitive grants.
   - A Disabled account is reactivated only explicitly.
   - Profile completion and onboarding are separate.
   - Nobody grants themselves authority.
4. Do not invent rules to fill gaps. If a task needs an open decision (`docs/phase-0/16-open-decisions-register.md`), isolate it and continue with independent work. Open examples: the MFA factor (AUTH-08), ownership transfer (AUTH-04), customer sign-in methods (A6).
5. Contract first: an endpoint is implemented or consumed only after its OpenAPI definition is in `backend/contracts/openapi/v1`.
6. No hard-coded user-facing strings. Arabic and English exist today. Target locales also include Saudi Arabic and Hebrew; add a locale only with its own properly authored translations, and never derive one dialect from another. RTL for Arabic and Hebrew.
7. Flutter UI work follows the `flutter-modern-ui` workflow, extends the existing design system, and updates `frontend/DESIGN.md`.
8. **No emoji anywhere in the application UI.**
9. No speculative abstractions, packages or infrastructure (for example, no Redis without a demonstrated requirement).
10. Never commit secrets. Do not commit, push, merge or delete branches unless asked.

## Flutter shared SDK (`frontend/sdk/`)

**SDK-FIRST: Before implementing, retaining, or modifying any Flutter capability, inspect `frontend/sdk/` and determine whether the SDK already provides it. If it does, use the SDK implementation and adapt Fusha's apps and packages to it. Do not build or retain a parallel implementation.**

These rules apply to every Flutter task, not only to SDK work.

1. `frontend/sdk/` is the single shared Flutter SDK and the foundation for every app and package under `frontend/`. Its packages: `firebase_cluster`, `force_update`, `local_storage`, `localization`, `monitoring`, `needle`, `nerd`, `networking`, `picasso`, `route_navigator`, `zone`. Other projects use it too, so it stays generic: no Fusha business logic goes into it.
2. Read the SDK source (not only package names or READMEs) before relying on it. Never assume an SDK API exists without finding it in the source.
3. Capability owners (mandatory):
   - Localization must use `sdk/localization`. App strings live in `lib/l10n/intl_<locale>.arb`; `dart run melos run l10n` generates `lib/generated/` with intl_utils (the SDK's generator) and routes intl imports through `package:localization/exports.dart`. Register `AppLocalizations.delegate` and the SDK's `Translate.delegate`. `configureDependencies` calls `installMergedMessageLookup()` (shared_services) before anything loads, because intl otherwise keeps only one generated catalog per locale and the other falls back to English. Material localizations stay `material_ui`'s `GlobalMaterialLocalizations`, which is a different class from `flutter_localizations`' one. The SDK keeps no current-locale state, so `LocalePreferenceCubit` holds the user's choice.
   - Navigation must use `sdk/route_navigator` exclusively. Apps do not depend on `go_router` (no `go_router` entry in any app `pubspec.yaml`), never import `go_router`, and never use `GoRouter`, `GoRoute` or any go_router API. Routes are declared with `NavRoute` and `GoRouteNavigator.setRoutes(...)`. The `GoRouteNavigator` registered in DI is registered with `getIt.registerLazySingleton`, disposed with `dispose()`, and `MaterialApp.router` uses its `routerConfig`. Code navigates through the navigator. `go_router` stays encapsulated inside `sdk/route_navigator`, and its version comes from `route_navigator`.
   - State management must use `sdk/nerd` (`package:nerd/nerd.dart`, never `bloc` or `flutter_bloc`). Cubit by default; `DeLoreanCubit` or `DeLoreanBloc` when a screen offers undo.
   - Dependency injection must use `sdk/needle` (`package:needle/needle.dart`, never `get_it`).
   - Networking must use `sdk/networking`. `shared_services`' `ApiClient` sits on its `APIClient` only to add Fusha's headers through `addInterceptor` and to map `RemoteFailure` to `app_core` failures from the Problem Details `status` and `code`. No other HTTP client.
   - Storage must use `sdk/local_storage` (`Storage`, behind `PreferenceStore`).
   - Monitoring must use `sdk/monitoring`: the `Tracker`, registered with `FushaTracking`. It has no provider until one is approved (Firebase Analytics conflicts with the FCM-only rule; Mixpanel needs a decision).
   - Other SDK packages are adopted according to their actual capabilities when Fusha needs them: `firebase_cluster` for FCM only, when the notifications domain is scheduled; `force_update` once there is an approved version source (Remote Config is not approved, and there is no backend endpoint yet); `zone` for location features; `picasso` for UI capabilities it provides without its own `Config`/`PicassoTheme` palette.
4. Verified exceptions, kept on purpose: `material_ui` localizations, `app_core` `Result` and `Failure` (Fusha's domain contract; nerd's `Failure` and dartz `Either` are not used), and `design_system` as Fusha's product design system. Any new exception must be verified and named the same way.
5. Do not modify SDK code, structure, APIs or configuration during normal development. Change it only for a verified critical defect or missing capability that adapting Fusha cannot solve and a small Fusha-side workaround would make unsafe or duplicated. Make the smallest backward-compatible change, state the problem and the affected package, and check the other SDK packages that depend on it. Never make large or breaking SDK changes silently.
6. When the SDK gains or changes capabilities, update the Fusha consumers (code, pubspecs, lockfile) and remove Fusha code the SDK now covers. Do not pull in unapproved SDK changes or unrelated dependency upgrades.
7. Never copy, fork, move or rename SDK packages, and never build competing infrastructure beside them.
8. Consume SDK packages as path dependencies relative to the consuming `pubspec.yaml` (`../../sdk/<package>` from `apps/*` and `packages/*`), and only the packages that project uses. They are not workspace members. Fusha tooling never formats or rewrites `sdk/` (format with `dart format apps packages tool`).
9. The SDK brings Firebase packages, including `firebase_auth` and `cloud_firestore`, into the apps transitively. Fusha code never imports or uses them; Firebase stays FCM-only, through `firebase_cluster`.
10. Known SDK limitations to respect until the SDK changes: `networking` does not expose response headers (no `Retry-After`) and reports 401 and 403 as one failure type, so read the status from the Problem Details body; `networking` words some failures with `Translate.current`, and `Translate` ships only `ar`, `en` and `ur`, so a new app locale (for example Hebrew) needs SDK strings first.
11. SDK adoption never changes Fusha's architecture (Clean Architecture, feature-first, BLoC/Cubit), business rules, backend contracts (`/api/v1`, Problem Details, backend-managed authentication), package responsibilities or the Customer/Management separation.

### Dart dot shorthands (Dart 3.10+)

Apply them consistently in all Flutter and Dart code under `frontend/apps` and `frontend/packages`, new and existing:
- Use them where the context type declares the member: enum values (also in switch cases and patterns), static constants and getters (`.min`, `.w600`, `.center`, `.zero`), static methods (`.parse(value)`), and named or factory constructors, including Flutter's redirecting base-type constructors (`.all(16)`, `.symmetric(...)`, `.circular(12)` for `EdgeInsetsGeometry` and `BorderRadiusGeometry`).
- Use `.new(...)` for unnamed constructors only where the type is written in the same declaration (`final ScrollController controller = .new();`).
- Never use them when the context type is missing, ambiguous or a different type (`Colors.red`, `Icons.close` and `AppSpacing.md` keep their prefix), for instance members, or by adding casts, variables or explicit types just to create a context. Keep `const` and runtime behavior unchanged.
- The analyzer has no lint or `dart fix` for this, only the "Convert to dot shorthand" assist. Validate every change with `flutter analyze` and the tests.

## Labels in documents

[APPROVED], [DIRECTIVE], [FACT], [REC], [OPEN], [FUTURE]. Never treat a recommendation as approved. If a change would contradict an approved decision, stop and record the conflict.

## Working method

- Read the matching file in `.claude/rules/` and the cited source section before editing.
- Plan non-trivial changes. Keep changes scoped to one stream (`docs/phase-0/12-parallel-development-plan.md`).
- A task is done when its checks have actually run and passed. For UI, rendered screens must also be verified. Report anything unverified.

## Comments
Never add comments to functions, widgets, components, variables, or other code unless they are genuinely necessary to explain complex logic or conflicts that are hard to detect or conflict with other (functions, widgets, components, variables) or I explicitly request them.
Avoid comments that simply describe what the code already makes clear.
Never rely on comments alone to understand or verify an implementation.
Always inspect the actual function, component, widget, or source code before making changes or drawing conclusions.
When debugging or modifying existing code, verify that comments match the actual implementation. Do not assume comments are accurate.
Remove or update outdated, misleading, or unnecessary comments when encountered.
Keep comments minimal, meaningful, and accurate.
Rule: The actual implementation is always the source of truth, never its comments.