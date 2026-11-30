# ADR-0001 — Replace the Firebase-first platform with NestJS, PostgreSQL and Prisma

**Status:** Accepted (owner approval, 2026-11-29)
**Supersedes:** the infrastructure statements listed below. Domain and product rules are **not** superseded.

## Context

The backend documents reviewed on 2026-11-26 selected a "Firebase-first Modular Monolith" (Cloud Functions Gen 2, Cloud Firestore, Firebase Authentication, Cloud Storage, App Check, Firestore/Storage Security Rules). `BACKEND_ARCHITECTURE.md` §21 already anticipated a later move to NestJS, so it kept the domain and application layers free of Firebase. The owner has since made the backend stack final.

## Decision

1. Backend: TypeScript, NestJS, modular monolith, REST API under `/api/v1`, PostgreSQL, Prisma, OpenAPI as the shared contract, Docker for local services, Jest and Supertest for tests.
2. Firebase is permitted **only** for Firebase Cloud Messaging (FCM). It is not used for authentication, database, file storage, backend functions or business logic.
3. Authentication and authorization are managed by the NestJS backend (ADR-0004).
4. Files are stored in S3-compatible object storage.
5. The new backend workspace is `backend/api`. *(Path superseded on 2026-11-29 by [ADR-0006](0006-repository-layout-backend-mobile.md): the backend is now the `backend/` project, and the legacy scaffold is at `backend/legacy/functions`.)* `backend/functions` remains in the repository unchanged until its retirement is decided (P0-OD-02). It must not be extended.
6. No microservices.

## Consequences

- All approved domain rules stay in force: module ownership, booking/capacity/reservation, attendance/check-in/NoShow, provider approval, authorization dimensions, Outbox reliability, idempotency. That covers `OPEN_DECISIONS.md` §2.1, §3.1, §4.1, §5.1, §7.1 and §14, and `DATA_MODEL.md` entities and invariants. Their implementation is re-expressed for PostgreSQL in `docs/phase-0/05-database-domain-mapping.md`. It is not redesigned.
- Wording such as "Firestore transaction" in a domain rule now means "database transaction" with the same guarantees.
- Clients have no direct database or storage access. All data access goes through the REST API. The approved default-deny posture therefore holds by construction.

## Superseded statements

| Document | Sections (infrastructure only) |
|---|---|
| `docs/backend/BACKEND_ARCHITECTURE.md` | Header metadata; §2 (2.1, 2.2, 2.4); §3 diagram platform labels; §5.1–§5.5 (direct Firestore access, Callable/HTTPS Functions); §6.1 Firebase Authentication; §6.4 Custom Claims; §7 Firestore Data Architecture (repository-abstraction principle kept); §13 Cloud Storage for Firebase; §14 "Scheduled Cloud Functions"; §15.1–§15.4; §19 project structure; §20 Firebase projects and Emulator; §21; §22 infrastructure bullets (Functions project, Admin SDK, Emulator; domain bullets kept; R-08, added 2026-11-30); §25 "Firebase-first" summary |
| `docs/backend/DATA_MODEL.md` | Header "Primary data platform: Cloud Firestore"; §2.2; §12 Proposed Firestore Structure; Firestore-specific parts of §13 and §15; "Firestore Timestamp" in §14 |
| `docs/backend/SECURITY_RULES.md` | Firestore/Storage Rules design (§7, §8 rule mechanics, §11 emulator tests), App Check (§9). Authorization principles, protected-state lists and test intentions remain valid as API authorization requirements |
| `docs/backend/API_CONTRACTS.md` | §2 transport strategy (Callable default, direct Firebase SDK access). Operation catalogue and requirements remain valid |
| `docs/backend/OPEN_DECISIONS.md` | §12 bullet "Backend direction: Firebase-first…"; §12 bullet on `backend/functions` path; §15 (workspace path); AUTH-09 and AUTH-10 mechanics; DATA-R batch Firestore mechanics |
| `docs/backend/FINAL_REVIEW_REPORT.md` | Platform summary (historical record) |
| `docs/product/PRD.md` | §10.7 "Firestore Security Rules must prevent…" — the backend API enforces this |

## Still open

Re-classification of the existing open items: `docs/phase-0/16-open-decisions-register.md` §5.
