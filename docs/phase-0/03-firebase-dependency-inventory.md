# 03 — Firebase Dependency Inventory

**Related:** [01 Audit](01-repository-audit-report.md) · [06 Flutter](06-flutter-integration-blueprint.md) · [15 Risks](15-migration-risks.md) · [16 Open Decisions](16-open-decisions-register.md)

**[DIRECTIVE]** Firebase is permitted **only** for Firebase Cloud Messaging (FCM) push delivery. It must not be used for authentication, database, business logic, backend functions or file storage.

**Phase 0 rule:** nothing listed here is deleted, renamed or edited in Phase 0. Dispositions are recommendations executed in Phase 1 or later.

Disposition values: **Keep** · **Replace** (functionality moves to the new stack) · **Remove** (no successor needed) · **Revise** (document text) · **Investigate**.

---

## 1. Inventory

### 1.1 Flutter packages and applications

| ID | Location | Responsibility | Kind | Disposition | Replacement | Risk / dependency |
|---|---|---|---|---|---|---|
| FB-01 | `packages/firebase_backend/pubspec.yaml` → `firebase_core ^5.1.0` | Firebase app initialization | Dependency | **Keep** (required by FCM) | — | Required transitively by `firebase_messaging` |
| FB-02 | `packages/firebase_backend/pubspec.yaml` → `firebase_auth ^7.0.1` | Identity | Dependency | **Remove** | Backend-managed auth via REST ([04](04-target-backend-architecture.md) §5) | Removing before replacement leaves no auth; order matters |
| FB-03 | `packages/firebase_backend/pubspec.yaml` → `cloud_firestore ^7.1.0` | Database | Dependency | **Remove** | REST API | None (unused) |
| FB-04 | `packages/firebase_backend/pubspec.yaml` → `firebase_storage ^14.0.1` | Files | Dependency | **Remove** | S3-compatible storage via backend-issued presigned URLs ([04](04-target-backend-architecture.md) §8) | None (unused) |
| FB-05 | `packages/firebase_backend/pubspec.yaml` → `firebase_messaging ^17.0.1` | Push | Dependency | **Keep** | — | Needs per-app Firebase config files (not present) |
| FB-06 | `packages/firebase_backend/lib/src/initialization/firebase_initializer.dart` | Init wrapper | Code | **Keep** (scope: FCM only) | — | — |
| FB-07 | `packages/firebase_backend/lib/src/instances/firebase_instances.dart` | Exposes Auth, Firestore, Storage, Messaging | Code | **Replace** with a messaging-only facade | `PushMessagingService` (FCM token, permission, foreground/background handlers) | Public API change for a package with no consumers |
| FB-08 | `packages/firebase_backend/lib/src/errors/firebase_failure_mapper.dart` | Maps Firebase error codes (auth/Firestore oriented) to `app_core` failures | Code | **Replace** | API error mapper in the new networking package ([06](06-flutter-integration-blueprint.md) §3); a small FCM-only mapper if needed | Its tests (FB-09) change with it |
| FB-09 | `packages/firebase_backend/test/firebase_failure_mapper_test.dart` | Tests FB-08 | Test | **Replace** with FCM-facade tests | — | — |
| FB-10 | `packages/firebase_backend/README.md`, `CHANGELOG.md` | Package documentation | Docs | **Revise** to FCM-only scope | — | — |
| FB-11 | Package name `firebase_backend` | Name implies Firebase is the backend | Naming | **Investigate** rename (e.g. `push_messaging`) | — | Rename touches root `pubspec.yaml` workspace list and `.idea` run configs; owner decision `P0-OD-12` |
| FB-12 | `packages/shared_models/README.md`, `lib/shared_models.dart`; `packages/shared_services/README.md`; `packages/shared_widgets/README.md` | Boundary text references Firebase models / `firebase_backend` | Docs | **Revise** wording | — | Cosmetic |
| FB-13 | Root `pubspec.yaml` workspace entry `packages/firebase_backend`; `pubspec.lock` (24 Firebase-related lines) | Workspace membership, lock | Config | **Keep**, regenerate lock after FB-02..FB-04 removal | — | Lock churn |
| FB-14 | Branch `feature/management-dashboard-auth-session`: `FirebaseAuthRepository`, `auth_injection.dart`, dashboard `pubspec.yaml` adds `firebase_core`, `firebase_auth` | Dashboard sign-in via Firebase | Code (unmerged) | **Replace before merge** — do not merge the Firebase data layer | `ApiAuthRepository` against backend; reuse `AuthRepository`, entities, `SessionCubit`, tests | If merged as-is, Firebase auth becomes live code; `P0-OD-13` |
| FB-15 | `apps/customer_mobile` Android/iOS | Push requires `google-services.json` / `GoogleService-Info.plist` and APNs setup | Config (absent) | **Investigate / add in FCM phase** | — | Platform setup, APNs key ownership |
| FB-16 | `apps/management_dashboard/web` | Web push would need a Firebase service worker | Config (absent) | **Investigate** whether dashboard needs push at all | — | `P0-OD-14` |
| FB-17 | `apps/management_dashboard/.flutter-plugins-dependencies` (local, untracked) | Generated plugin list | Generated | No action | — | — |

### 1.2 Backend

| ID | Location | Responsibility | Kind | Disposition | Replacement | Risk |
|---|---|---|---|---|---|---|
| FB-20 | `backend/functions/package.json` → `firebase-functions 7.4.0`, `firebase-admin 14.5.1`, dev `firebase-tools 15.37.0` | Runtime, Admin SDK, CLI | Dependency | **Replace** | NestJS app (new path) | None — no exported functions |
| FB-21 | `backend/functions/src/infrastructure/firebase/admin-app.ts` | Admin app init | Code | **Remove** (with workspace) | For FCM sending, the NestJS `notifications` module uses `firebase-admin` **messaging only**, isolated in one infrastructure adapter | Keeping `firebase-admin` server-side for FCM is consistent with the directive (FCM only) |
| FB-22 | `backend/functions/src/shared/kernel/result.ts`, `application-error.ts` + tests | Generic primitives | Code | **Port** concepts to new backend | Same semantics in NestJS `shared/kernel` | Low |
| FB-23 | `backend/functions/ARCHITECTURE.md`, `TOOLCHAIN.md`, `src/modules/README.md` | Workspace docs | Docs | **Revise / retire** after superseding ADR | New backend README | — |
| FB-24 | `backend/functions/.gitignore` (`.firebase/`) | Ignore rules | Config | Retire with workspace | — | — |
| FB-25 | `.github/workflows/backend-ci.yaml` | CI for `backend/functions/**` | CI | **Replace** path filter and steps for the new backend | [13](13-dev-environment-tooling.md) §5 | Keep until workspace retired |
| FB-26 | Firebase CLI config (`firebase.json`, `.firebaserc`, rules, indexes) | — | Config (absent) | **Do not create** | — | — |

Retirement of `backend/functions` itself is owner decision `P0-OD-02`.

### 1.3 Documentation (authoritative documents — revise only through ADR)

| ID | Document | Firebase-specific content | Disposition |
|---|---|---|---|
| FB-30 | `docs/backend/BACKEND_ARCHITECTURE.md` | Title/metadata, §2 (Firebase-first, Functions Gen 2, Firestore, Firebase Auth, Cloud Storage, App Check, Rules, Emulator), §3 diagram, §5 (direct Firestore reads, Callable/HTTPS), §6.4 custom claims, §7 Firestore adapter, §13 Cloud Storage, §14 scheduled Cloud Functions, §15.1–15.4, §19 project tree, §20 Firebase projects, §21 migration | **Revise** via ADR; domain sections §8–§11 keep their rules |
| FB-31 | `docs/backend/DATA_MODEL.md` | Header "Primary data platform: Cloud Firestore", §2.2, §12 Firestore structure, §13, §14 (Firestore Timestamp), §15 indexes | **Revise**: keep entities/invariants; replace storage sections with relational schema plan |
| FB-32 | `docs/backend/SECURITY_RULES.md` | Firestore/Storage Rules design, App Check, Emulator tests | **Revise**: becomes API authorization + storage access spec |
| FB-33 | `docs/backend/API_CONTRACTS.md` | Callable default transport, Firestore transaction wording | **Revise**: REST `/api/v1` |
| FB-34 | `docs/backend/OPEN_DECISIONS.md` | §12 "Firebase-first" established decision, §15 workspace path, AUTH-09/10, DATA-01..10, DATA-R batch, OPS-01 | **Revise**: record supersession; mark obsolete items ([16](16-open-decisions-register.md) §5) |
| FB-35 | `docs/backend/FINAL_REVIEW_REPORT.md` | Firebase-first summary | Keep as historical record; add pointer to superseding ADR |
| FB-36 | `docs/product/PRD.md` §10.7 "Backend Enforcement" | "Firestore Security Rules must prevent unauthorized direct status changes" | **Revise** to "the backend API must prevent…" |

## 2. Summary counts

| Category | Keep | Replace | Remove | Revise | Investigate |
|---|---:|---:|---:|---:|---:|
| Flutter dependencies | 2 (`firebase_core`, `firebase_messaging`) | — | 3 (`firebase_auth`, `cloud_firestore`, `firebase_storage`) | — | — |
| Flutter code/tests | 1 | 3 | — | — | 1 (name) |
| Backend | — | 2 | 1 | 1 | — |
| Config | 1 | 1 | — | — | 2 (mobile and web push config) |
| Documents | 1 | — | — | 7 | — |

## 3. Migration order (recommended)

```mermaid
flowchart LR
  A[ADR: supersede Firebase-first] --> B[NestJS auth endpoints live in dev]
  B --> C[ApiAuthRepository replaces FirebaseAuthRepository on dashboard branch]
  C --> D[Remove firebase_auth, cloud_firestore, firebase_storage from firebase_backend]
  D --> E[Reduce firebase_backend to FCM facade]
  E --> F[Notifications phase: FCM config per app, device-token endpoint, server FCM adapter]
  A --> G[Retire backend/functions after new backend CI is green]
```

FCM is only needed when the notifications slice begins ([11](11-product-roadmap.md) Phase 5). Until then `firebase_backend` can stay unused.

## 4. Push-notification boundary (target)

- **Client:** obtains FCM registration token, requests OS permission, registers the token with `POST /api/v1/me/devices` (contract in Phase 5). The payload is a hint only; the client refetches state from the API (`BACKEND_ARCHITECTURE.md` §12.3 [APPROVED]).
- **Server:** `notifications` module consumes Outbox events, resolves recipients and locale, renders localized text, and sends through an `FcmPushSender` adapter using `firebase-admin` messaging. No other Firebase Admin API is imported. Credentials come from the secret store, never the repository.
