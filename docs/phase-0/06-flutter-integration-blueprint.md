# 06 — Flutter Migration and Integration Blueprint

**Related:** [03 Firebase](03-firebase-dependency-inventory.md) · [07 API](07-api-contract-strategy.md) · [08 Localization](08-localization-rtl-architecture.md) · [09 Theme](09-adaptive-theme-architecture.md) · [10 Design System](10-design-system-ui-skills-plan.md)

**[DIRECTIVE]** Clean Architecture, feature-first, BLoC/Cubit, `go_router`, `get_it`, REST via OpenAPI contract, shared Design System and packages. **[APPROVED]** No business logic in Flutter (`BACKEND_ARCHITECTURE.md` guardrail 1); client checks are UX only.

---

## 1. Current state (both apps) [FACT]

Shell only: `main.dart` → `configureDependencies()` → `MaterialApp.router` with `AppTheme`, `gen-l10n` (`ar`, `en`), one placeholder route. No networking, session, persistence, Firebase or feature logic on the audited branch. The unmerged dashboard branch adds Firebase-based auth (to be replaced, FB-14).

**Firebase responsibilities to replace:** sign-in/sign-up/Google/linking/sign-out and auth-state stream (dashboard branch only). Nothing else uses Firebase. FCM is introduced later, for the mobile app first.

## 2. Target layering

```mermaid
flowchart TB
  subgraph App["apps/<app>/lib"]
    P[features/x/presentation: pages, widgets, cubits]
    DOM[features/x/domain: entities, repository interfaces, use cases when non-trivial]
    DATA[features/x/data: repository impls, mappers from API DTOs]
    CORE[core: di, routing, session, app config]
  end
  subgraph Shared["packages"]
    APIC[fusha_api_client: generated DTOs + endpoints]
    NET[app_network: dio setup, interceptors, error mapping, token store port]
    APPC[app_core: Result, Failure]
    DS[design_system]
    SW[shared_widgets: state views]
    SS[shared_services: theme/locale preference resolution, pure Dart]
    PUSH[firebase_backend → FCM facade only]
  end
  P --> DOM
  DATA --> DOM
  DATA --> APIC
  DATA --> NET
  P --> DS
  P --> SW
  CORE --> NET
  NET --> APPC
  DOM --> APPC
```

Rules [REC]:

1. Generated API DTOs never cross into `domain` or `presentation`; `data` maps them to feature entities.
2. A feature's domain depends only on `app_core` (and `shared_models` if a model is genuinely shared — current README rules stay).
3. Use-case classes are added only when a repository call is not enough (avoid ceremony).
4. Cubit by default; BLoC where event transformation matters (search debounce, pagination streams).

## 3. Networking architecture

**[REC]** New package `packages/app_network` (Flutter-independent where possible), built on `dio`.

| Concern | Design |
|---|---|
| Base URL / environment | `AppConfig` from `--dart-define` (`API_BASE_URL`, environment name); no secrets in the client |
| Interceptors (order) | request-id (`X-Request-Id`, UUID) → locale (`Accept-Language` from the active app locale) → auth (bearer access token) → idempotency (adds `Idempotency-Key` for commands; key generated once per user intent and reused on retry) → refresh-on-401 (single-flight; queued requests replay after one refresh; refresh failure ends the session) → error mapping |
| Retries | Only for idempotent requests (GET) and commands carrying an idempotency key; exponential backoff with jitter; never retry 4xx except 408/429 with `Retry-After` |
| Timeouts | Connect/receive timeouts configured centrally |
| Error mapping | `problem+json` → `Failure` subtypes carrying stable `code`; transport errors → `NetworkFailure` |
| Uploads | Two-step presigned flow ([04](04-target-backend-architecture.md) §8): request URL from API, `PUT` directly to storage, then `complete` |
| Pagination | Cursor helper returning `Page<T>(items, nextCursor)` |
| Testing | `dio` adapter mocks in unit tests; Prism mock server for integration ([07](07-api-contract-strategy.md) §6) |

### 3.1 `app_core` extensions [REC]

The existing `Failure` types stay. Add, in Phase 1, only what the API contract needs:

| New type | When |
|---|---|
| `ForbiddenFailure` | 403 (authenticated but not permitted) — distinct from `UnauthorizedFailure` (401) |
| `NotFoundFailure` | 404 (including "not visible to caller") |
| `ConflictFailure` | 409 state conflict / idempotency conflict |
| `RateLimitedFailure` | 429 with retry-after |
| `code` | Already present on `Failure`; carries the stable API error code used for localization |

User-facing messages are produced from `code` via ARB keys, never from server English text.

## 4. Authentication integration

Reuse from `feature/management-dashboard-auth-session` [REC]: `AuthRepository` interface, `AuthenticatedUser`, `AuthorizationContext`, `ProviderMembership`, `SessionCubit`/`SessionState`, cubit tests. Replace `FirebaseAuthRepository` with `ApiAuthRepository`.

| Element | Design |
|---|---|
| Token storage port | `TokenStore` interface in `app_network`; mobile impl `flutter_secure_storage`; web impl in-memory access token + HttpOnly refresh cookie handled by the browser (`P0-OD-07`) |
| Session lifecycle | `SessionCubit` states: `Initial`, `Restoring`, `Unauthenticated`, `Authenticated(user)`, `MfaRequired(challenge)`, `AccountRestricted(status)`, `Failure` |
| Session restore | On start, attempt refresh; success → load `/api/v1/me` |
| Authorization context | `GET /api/v1/me/access-context` returns platform roles, memberships and permissions as **display hints**; the UI hides unavailable actions but every action is still authorized server-side [APPROVED AUTH-11] |
| Provider context switch | Dashboard keeps a selected provider context in `ProviderContextCubit`; switching re-fetches scoped data; never sent as authority, only as the route segment the backend verifies |
| Google Sign-In | Mobile: `google_sign_in` → ID token → `POST /api/v1/auth/google`. Web: Google Identity Services → ID token → same endpoint. Linking is an explicit, authenticated action |
| MFA | Dashboard flows for enrollment and challenge; mobile only if customers ever need MFA (not required by current decisions) |
| Router guard | `go_router` `redirect` + `refreshListenable` bound to `SessionCubit`; dashboard also guards Platform Admin vs Provider areas using the access context (UX only) |
| Sign-out | Revokes session server-side, clears token store, resets scoped `get_it` registrations |

## 5. Session and error handling

| Situation | Behavior |
|---|---|
| 401 `token_expired` | Silent refresh, replay once |
| 401 after refresh / refresh reuse detected | End session → sign-in screen with neutral message |
| 403 | Show permission state on that screen; do not sign out |
| Account `Suspended`/`Disabled` (`account_restricted` code) | Dedicated restricted screen; no protected calls |
| 409 conflict | Refetch authoritative state, explain the change ("this booking was already approved") |
| Capacity / backlog retryable codes | Offer retry; never display a booking as confirmed until the server says so [APPROVED PRD §12.3] |
| Network loss | Offline banner; commands not auto-replayed after app restart unless their idempotency key was persisted |

## 6. Contract consumption

**[REC]** Generate a Dart client from the approved OpenAPI document into `packages/fusha_api_client` using `openapi-generator` (`dart-dio` generator with `json_serializable`). Generated code is committed, regenerated by a script, and never edited by hand. Alternative (hand-written DTOs) is recorded in `P0-OD-09`. Details in [07](07-api-contract-strategy.md) §5.

## 7. Repository boundaries

- One repository interface per feature aggregate (e.g. `BookingsRepository`, `ActivityCatalogRepository`).
- Repositories return `Result<T>`; they never throw across the boundary.
- Caching: in-memory per session by default; persistent caching (e.g. categories) only where a feature justifies it; caches never become authority for booking, capacity or permission state.

## 8. UI states

Every data-driven screen implements five explicit states, built from shared components so they look the same everywhere:

| State | Component (to create in `shared_widgets` on top of `design_system`) |
|---|---|
| Loading (first load) | `AppSkeleton` / `AppShimmer` from design system, shaped like the content |
| Empty | `EmptyStateView` (icon, title, body, optional action) |
| Error | `ErrorStateView` (localized message from failure `code`, retry) |
| Success | Content |
| Partial / refreshing | Content + inline progress (`AppLinearProgress`) |

Cubit states model these as a sealed hierarchy per screen. No emoji in any state copy [DIRECTIVE].

## 9. Localization, RTL and theme integration

- Locale preference: `LocalePreferenceCubit` (system, or one of the four locales) persisted locally and, when signed in, synced to the user profile so push notifications use the same locale ([08](08-localization-rtl-architecture.md)).
- Theme preference: `ThemePreferenceCubit` + `AmbientThemeResolver` ([09](09-adaptive-theme-architecture.md)).
- `MaterialApp.router` receives `locale`, `themeMode`, `theme`, `darkTheme` from these cubits; `AppTheme` receives the resolved locale and ambient palette.

## 10. App-specific notes

### 10.1 Customer Mobile

- Guest browsing is allowed [APPROVED PRD §4.1]; auth is required at booking and account actions — the router allows anonymous discovery routes.
- FCM integration (Phase 5): permission prompt at a meaningful moment, token registration endpoint, deep-link handling from notification taps into `go_router`.
- Maps and location (features 1, 3) use a maps SDK selected later (`P0-OD-23`).

### 10.2 Management Dashboard (Flutter Web)

- **[APPROVED]** The Provider Dashboard and the Platform Admin Dashboard are **independent dashboards** with separate permissions, responsibilities, navigation, shells and authorization boundaries. They are not one combined dashboard. **[APPROVED 2026-11-29, ADR-0002]** For now both are delivered from the single Flutter Web application `apps/management_dashboard`; the code stays modular so they can become separately deployable later.
- Route trees: a provider tree and a platform-admin tree with separate shells (provider path shape provisional until the Organization mapping, A3, is decided); shells use `AppNavigationRail` (desktop) and `AppNavigationBar` (narrow).
- Platform Admin area requires completed MFA before rendering.

## 11. Migration sequence (Flutter)

1. Add `app_network`, extend `app_core` failures, add `TokenStore`.
2. Generate `fusha_api_client` from the Phase 1 auth contract.
3. Port the dashboard auth branch: keep interfaces/cubit/tests, add `ApiAuthRepository`, drop Firebase deps.
4. Add locale and theme preference cubits (both apps) and the four-locale ARB set.
5. Add shared state views.
6. Mobile auth and guest browsing in Phase 2/3 slices.

No Flutter behavior changes in Phase 0.
