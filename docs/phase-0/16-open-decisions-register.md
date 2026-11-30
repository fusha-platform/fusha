# 16 — Open Decisions Register (Phase 0, updated in Phase 1)

**Related:** every document in this package. Existing register: `docs/backend/OPEN_DECISIONS.md` (remains authoritative for its items).

New identifiers use the prefixes `CF-` (conflict) and `P0-OD-` (Phase 0 open decision) so they never collide with existing `AUTH-`, `PROV-`, `CAP-`, `BOOK-`, `BKG-R`, `ATT-`, `DATA-`, `API-`, `OPS-`, `BMS-R` identifiers.

Priority: **P1-gate** = must be decided before Phase 1 starts · **P1** = decide during Phase 1 · **Later** = before the phase named.

---

## 1. Decision status after owner approval (2026-11-29)

Status vocabulary: **Approved** (recorded before) · **Approved, previously unrecorded** · **Approved now** (2026-11-29) · **Recommendation** · **Deferred** · **Open (operational detail)**. Review that produced these: [18](18-decision-reconciliation-review.md).

| ID | Subject | Status | Record |
|---|---|---|---|
| CF-01 | Backend stack (NestJS, PostgreSQL, Prisma, REST, OpenAPI; FCM only) | Approved; documentation superseded | [ADR-0001](../adr/0001-nestjs-postgresql-platform.md) |
| CF-03 | Independent Provider and Platform Admin dashboards; one Flutter Web app for now | Independence: Approved. Deployment unit: Approved now (A2) | [ADR-0002](../adr/0002-dashboard-application-structure.md) |
| CF-04 | `Withdrawn` application outcome | Approved, previously unrecorded (D-04); added to `DATA_MODEL.md` §5.3 | `OPEN_DECISIONS.md` §16.2 |
| CF-05 | Authorization safeguards | Approved, previously unrecorded (D-05..D-09); workflows Open (operational detail) under AUTH-02/06/07/08 | [ADR-0003](../adr/0003-identity-authorization-safeguards.md) |
| CF-06 | Organization (independent; members, roles, branches) | Concept Approved; mapping to Business/Organizer/Membership/Branch **Deferred (A3)** — before Phase 2 | `OPEN_DECISIONS.md` §16.3 |
| CF-07 | Provider roles Business Owner, Organizer, Staff | Approved at product level; membership enum detail Open under AUTH-03 (incl. `Manager`) | — |
| P0-OD-01 | Backend workspace path | Approved now (A8): `backend/api`; superseded 2026-11-29 by the `backend/` project layout | ADR-0001, ADR-0006 |
| P0-OD-02 | Retire `backend/functions` (now `backend/legacy/functions`) | Deferred until new backend CI is green | — |
| P0-OD-04 | Redis / broker | Deferred until an operational requirement exists. Outbox table in PostgreSQL follows from the approved atomicity rule | — |
| P0-OD-07 | Token storage | Principles Approved (A4). Web cookie, CSRF, SameSite and domain layout **Approved 2026-11-30** (D-A1, R-05) | [ADR-0004](../adr/0004-authentication-token-storage.md), §6 |
| P0-OD-05 | Access-token lifetime, signing, key rotation | **Approved 2026-11-30** (D-A4) | [ADR-0004](../adr/0004-authentication-token-storage.md), §6 |
| P0-OD-16 | Transactional email provider | Local delivery **Approved 2026-11-30** (Mailpit, D-A7); production provider Deferred to hosting (P0-OD-22), configurable over SMTP | §6 |
| P0-OD-08 | API conventions | Errors and no-envelope Approved now (A5); pagination **Deferred** to first list endpoint | [ADR-0005](../adr/0005-api-error-and-response-conventions.md) |
| P0-OD-13 | Unmerged auth branch | Deferred (A9): do not merge; port Firebase-independent parts before the dashboard auth task; branch left unchanged | `OPEN_DECISIONS.md` §16.3 |
| A6 | Customer Mobile sign-in methods | Deferred until the customer authentication contract. Customer auth operations stay `x-status: draft` | ADR-0004 "Still open" |
| R-01 | `identity` module in Phase 1 | **Approved 2026-11-30**, limited scope | §6 |
| IP-01 | Account creation, email verification, password reset | **Approved 2026-11-30** (D-A2) | §6 |
| IP-02 | Google sign-in matching an existing email | **Approved 2026-11-30** (D-A5) | §6 |
| A7 | Roadmap stage mapping | Recommendation (proposal) | [11](11-product-roadmap.md) §1.1 |
| A10 | Claude Code instructions and `DESIGN.md` | Approved now; activated after corrections C-20..C-27 | `/CLAUDE.md`, `/.claude/rules/`, `/DESIGN.md` |

## 2. ADR process

ADRs live in `docs/adr/` (index: [docs/adr/README.md](../adr/README.md)). Each ADR that changes an authoritative document lists the exact sections, and a superseded notice is added to those documents; the historical text is kept. The `OPEN_DECISIONS.md` resolution workflow (§13) is followed for domain changes.

## 3. Conflict register

| ID | Conflict | Sources | Options | Recommendation | Consequence |
|---|---|---|---|---|---|
| **CF-01** | Platform: recorded "Firebase-first Modular Monolith, Cloud Functions Gen 2, Firestore, Firebase Auth, Cloud Storage" vs the approved NestJS/PostgreSQL/Prisma/REST/OpenAPI stack, FCM only | `OPEN_DECISIONS.md` §12, §15; `BACKEND_ARCHITECTURE.md` §2 | Stack is approved and not an option; only the documentation method was open | **Resolved 2026-11-29:** ADRs + superseded notices ([ADR-0001](../adr/0001-nestjs-postgresql-platform.md)) | Infrastructure sections kept as history with notices; domain rules unchanged; items in §5 re-classified |
| **CF-02** | Workspace path `backend/functions` (accepted) vs new backend | `OPEN_DECISIONS.md` §15 | (a) new `backend/api`; (b) rewrite in place | (a) | Two workspaces briefly; cleaner history |
| **CF-03** | Approved: Provider Dashboard and Platform Admin Dashboard are independent dashboards with separate permissions and responsibilities. Recorded deployment unit: "one Flutter Web app with separate … logical contexts" | `OPEN_DECISIONS.md` §12 (line "Management Dashboard is one Flutter Web app…"), BMS-R03 | Deployment unit: (a) one Flutter Web app; (b) two apps | **Resolved 2026-11-29 (A2):** (a) for now, as two independent dashboard experiences with separate routes, shells and authorization; never one combined dashboard ([ADR-0002](../adr/0002-dashboard-application-structure.md)) | Modular structure keeps a later split possible |
| **CF-04** | ProviderApplication `Withdrawn` accepted as distinct outcome, absent from `DATA_MODEL.md` status list | `OPEN_DECISIONS.md` §3.1 (8); `DATA_MODEL.md` §5.3 | Add `Withdrawn` to the model | Add via the resolution workflow | Schema enum includes `Withdrawn` |
| **CF-05** | Approved principles not fully recorded in the repository: last Super Admin protection, separation of duties, delegation authority ceiling, independent prior approval for sensitive grants, explicit reactivation of Disabled accounts, profile completion vs onboarding, no self-granting of authority. Repository recorded only the provider permission ceiling and no self-elevation; last Super Admin and disable enforcement appeared only as open items (AUTH-06, AUTH-07) | `OPEN_DECISIONS.md` §2; `SECURITY_RULES.md` §4.3 | Not a decision; a recording gap | **Recorded 2026-11-29** as approved principles ([ADR-0003](../adr/0003-identity-authorization-safeguards.md), `OPEN_DECISIONS.md` §16.2) | Operational workflows remain open under AUTH-02/06/07/08 |
| **CF-06** | Approved: Organization is an independent organization with members, roles and branches. Repository models Business and Organizer as distinct provider entities; Branch belongs to exactly one Business (`DATA_MODEL.md` §6.1); no Organization entity is defined | `DATA_MODEL.md` §4–§6 | Mapping options (owner to decide): e.g. Organization as the provider entity with Business/Organizer as types; a single Organization entity with a type attribute; another owner-defined mapping | **Deferred (A3)** — no mapping is assumed; Organizer branch support neither approved nor rejected | Must be resolved before Phase 2; provider module, routes and `ProviderType` remain provisional |
| **CF-07** | Brief provider roles "Business Owner, Organizer, Staff"; repository membership roles `Owner`, `Manager`, `Staff` (PRD actor types include Business Owner, Organizer, Staff) | brief §7; `DATA_MODEL.md` §4.3; PRD §4 | Treat PRD actor types as personas, membership roles as authorization roles | As recommended; finalize under AUTH-03 | Avoids a role named "Organizer" colliding with provider type Organizer |
| **CF-08** | Callable Functions as default transport (API-R01) vs REST `/api/v1` | `API_CONTRACTS.md` §2; brief §2 | Supersede transport parts | Supersede; API-R principles otherwise kept | Contract strategy per [07](07-api-contract-strategy.md) |
| **CF-09** | Firebase Auth, custom claims (AUTH-09), App Check (AUTH-10) vs backend-managed auth | `OPEN_DECISIONS.md` §2 | Replace mechanisms, keep principles (claims are hints; App Check never replaced authorization) | As recommended; App Check replaced by rate limiting/abuse controls (API-09); device attestation reconsidered later | AUTH-09 becomes JWT-claims policy; AUTH-10 obsolete |
| **CF-10** | Existing backend uses Vitest; directive says Jest/Supertest subject to verification | `backend/functions/package.json`; brief §2 | Jest for new backend | Jest, verified in P1 (`P0-OD-19`) | — |
| **CF-11** | PRD leaves languages open (§12.5, Q13); directive fixes four locales | PRD; brief §4 | Record in ADR-0002 | Record | PRD Q13 resolved for languages; currencies still BOOK-05 |
| **CF-12** | Direct Firestore reads/writes governed by Rules (DATA-R05/R06, `SECURITY_RULES.md`) vs API-only access | `OPEN_DECISIONS.md` §9 | No direct client database or storage access | Adopt; default deny is preserved by construction | DATA-02/03/04 obsolete or transformed (§5) |
| **CF-13** | Documentation hygiene: missing `README_AR.md`; duplicate PRD §10.7; OPEN_DECISIONS section order and duplicate bullet | repository | Fix in a docs PR | Fix after approval | None functional |

## 4. Phase 0 open decisions

| ID | Priority | Question | Why it matters | Options | Recommendation | Consequence |
|---|---|---|---|---|---|---|
| P0-OD-01 | P1-gate | Where does the NestJS backend live? | Paths, CI filters, ownership | `backend/api`; `apps/api`; root | `backend/api` | Keeps backend under `backend/` |
| P0-OD-02 | P1 | When to retire `backend/functions` and its CI | Avoid two backends | Immediately; after new CI green; keep | After new CI green | Portable kernel code moved first |
| P0-OD-03 | P1 | PostgreSQL schema-per-module with Prisma multi-schema? | Boundary clarity | Multi-schema; single schema + prefixes | Multi-schema if verified | Fallback documented |
| P0-OD-04 | P1-gate | Background processing infrastructure | Reliability vs simplicity | PostgreSQL outbox + SKIP LOCKED; pg-boss; Redis/BullMQ; broker | PostgreSQL outbox, no Redis | Fewer moving parts; broker later if needed |
| P0-OD-05 | P1 | Access-token lifetime, signing algorithm, key rotation | Security/UX | 5–15 min; EdDSA/ES256 | ≈10 min, asymmetric, `kid` rotation | — |
| P0-OD-06 | P1 (before P2 admin) | MFA factor(s) | Admin security (AUTH-08) | TOTP; WebAuthn; SMS | TOTP first, WebAuthn later; no SMS | Recovery codes required |
| P0-OD-07 | P1-gate | Web token storage | XSS/CSRF exposure | HttpOnly refresh cookie; memory only; localStorage | HttpOnly cookie + memory access token; never localStorage | Requires same-site or CORS-credentials setup |
| P0-OD-08 | P1-gate | API conventions | Client and backend shape | As in [07](07-api-contract-strategy.md); envelope | No envelope, RFC 9457, cursor pagination | Closes the "no envelope approved" gap in `API_CONTRACTS.md` §8 |
| P0-OD-09 | P1 | Dart client generation | Productivity vs control | Generated (dart-dio + json_serializable); hand-written | Generated, isolated package | Generator pinned |
| P0-OD-10 | Later (P3) | Required content locales for provider-authored text | Data completeness vs provider burden | All 4 required; source + optional; admin-translated | Source required, others optional, UI shows content locale | Translation tables |
| P0-OD-11 | P1 | Arabic fallback for users in other Arabic regions | Which dialect they see | Palestinian; Saudi; ask user | Palestinian default + explicit choice | — |
| P0-OD-12 | P1 | Rename `firebase_backend` | Clarity | `push_messaging`; keep | Rename when reduced to FCM | Touches workspace list |
| P0-OD-13 | P1-gate | Unmerged `feature/management-dashboard-auth-session` | Firebase auth must not land | Merge; close; port | Port reusable parts into a new branch; close old branch after | Tests retained |
| P0-OD-14 | Later (P5) | Does the dashboard need web push? | FCM web config, service worker | Yes; no (email + in-app) | No for MVP | Simpler web build |
| P0-OD-15 | P1 | Module boundary enforcement tool | Prevent cross-module coupling | eslint-plugin-boundaries; dependency-cruiser | dependency-cruiser in CI | — |
| P0-OD-16 | P1 | Transactional email provider | Verification, reset | Any SMTP/API provider | Choose with hosting | Mailpit locally |
| P0-OD-17 | P1 | Object storage provider | Media and documents | AWS S3; Cloudflare R2; other S3-compatible | Choose with hosting; MinIO locally | Presigned flow is provider-neutral |
| P0-OD-18 | P1 | Observability backend | Ops | Any OpenTelemetry-compatible | Choose with hosting | — |
| P0-OD-19 | P1 | Jest setup compatibility (ESM/TS/Prisma) | Directive "subject to verification" | ts-jest; @swc/jest | Verify both; pick fastest that passes | Record in toolchain doc |
| P0-OD-20 | Later (P5) | May the attendance finalization claim/lease protocol be simplified under PostgreSQL row locks? | Approved protocol "remains in force" | Keep as is; simplify with decision | Keep as is initially | Any change requires an `OPEN_DECISIONS.md` update |
| P0-OD-21 | Later (P6) | Geospatial support | Map/nearby | PostGIS; bounding boxes | PostGIS | Managed PG must support it |
| P0-OD-22 | P1 | Hosting, regions, managed PostgreSQL with PITR | Residency, cost, cookies | Cloud provider options | Decide with OPS-05 and DATA-09 | Drives P0-OD-07/16/17/18 |
| P0-OD-23 | Later (P6) | Maps SDK for mobile/web | Feature 3 | Google Maps; Mapbox; others | Decide with licensing and Arabic/Hebrew labels | — |
| P0-OD-24 | P1 | Localization reviewers per locale | Dialect quality | Internal; agency | Named reviewer per locale | — |
| P0-OD-25 | Later (P8) | Chart axis direction in RTL dashboards | Analytics UX | Mirror; keep LTR time axes | Keep LTR time axes | — |
| P0-OD-26 | Later | Hijri calendar display for Saudi Arabic | Cultural fit | Gregorian only; optional Hijri | Gregorian MVP | — |
| P0-OD-27 | P1 | Digit shapes for Arabic locales | Readability, consistency | Western; Eastern Arabic-Indic; per locale | Western for both, reviewer-confirmed | Formatting config |
| P0-OD-28 | P1 | Default ambient mode | First impression vs predictability | Off; seasonal; seasonal+weather | Seasonal | Weather opt-in |
| P0-OD-29 | Later | Sunset-based automatic brightness | User control | Not offered; explicit fourth mode | Not offered in MVP | — |
| P0-OD-30 | Later | Weather data provider | Theme ambient, feature 19 | Any; backend proxy | Backend proxy, provider TBD | No client keys |
| P0-OD-31 | Later | Curated seasonal/cultural calendar | Ramadan, Eid, holidays | Static; admin-managed | Admin-managed per market | Sensitive content review |
| P0-OD-32 | Later | Sync theme/locale preferences to profile | Cross-device consistency | Local only; synced | Synced locale (needed for push); theme local | — |
| P0-OD-33 | Later (P7) | UGC moderation policy | Safety, legal | Pre-moderation; post-moderation + reporting | Post-moderation with reporting and provider-response rules | Moderation tooling in admin |
| P0-OD-34 | Later (P6) | Personalization data and consent | Privacy | Opt-in; opt-out | Decide with DATA-09 | — |
| P0-OD-35 | Later (P10) | AI provider and grounding/safety policy | Features 5, 16, 20 | Provider options | Decide in P10 with privacy review | — |
| P0-OD-36 | Later (P11) | Online payment provider for target markets | Features 26, 27 | Regional gateways | Research during P8 | BOOK-04 |
| P0-OD-37 | Later (P9) | Itinerary booking atomicity | Feature 8 | All-or-nothing; best effort | Best effort with explicit per-item outcomes (each booking keeps its own capacity transaction) | — |
| P0-OD-38 | Later (P9) | Waitlist offer and fairness policy | Feature 10 | FIFO with timed offers; lottery | FIFO with timed offer hold | Reuses hold semantics |
| P0-OD-39 | Later (P12) | Open Experiences by individuals vs mandatory provider approval | Feature 29 | New approved provider type; per-listing review | Per-listing review under a lightweight approved provider type | Requires PROV update |
| P0-OD-40 | P1 | npm vs pnpm for the backend | Tooling | npm; pnpm | npm (consistency) | — |
| P0-OD-41 | P1 | Content policy for place names and market labels across locales | Sensitivity, legal | Owner-defined policy | Owner-defined, reviewed per locale | Applies to seeds, categories, maps |
| P0-OD-42 | Later (theme task) | How automatic, manual and system theme modes interact | Owner asked for adaptive behavior without unexpected overrides | (a) weather/season adjust only an ambient palette, brightness always user-chosen; (b) additionally an explicit opt-in "automatic" mode in which conditions may also select brightness | Recommendation (a), with (b) available as an opt-in if wanted | See [09](09-adaptive-theme-architecture.md) §1 |

## 5. Carry-forward of existing open items

Status: **Open** (unchanged), **Transformed** (same question, new platform wording), **Obsolete** (question disappears with Firebase), **Resolved by directive**.

| Existing ID | Status | Note |
|---|---|---|
| AUTH-01 PlatformRole schema | Open | Storage becomes PostgreSQL table; P2 blocker |
| AUTH-02 Permission catalogue | Open | P2 blocker |
| AUTH-03 Organizer membership enums | Open | See CF-07 |
| AUTH-04 Ownership transfer | Open | — |
| AUTH-05 OrganizerBusinessLink | Open | — |
| AUTH-06 Super Admin bootstrap, last Super Admin | Open (principle recorded via CF-05) | Bootstrap via CLI/one-time migration task, never public registration |
| AUTH-07 Suspended/Disabled enforcement | Partially resolved 2026-11-30 (D-A3) | Sign-in and refresh denied; a state change revokes sessions and bumps `authz_ver`. The audited admin operation and membership suspension remain Phase 2 (D-B13) |
| AUTH-08 MFA policy | Open | P0-OD-06 |
| AUTH-09 Custom claims | Resolved 2026-11-30 (D-A4) | Claims `sub`, `sid`, `aud`, `authz_ver`, `amr`, `auth_time`; never roles or permissions |
| AUTH-10 App Check / direct paths | Obsolete | Replaced by API-only access and API-09 abuse controls |
| AUTH-11 Context selection | Open | Route-based context ([07](07-api-contract-strategy.md) §2) proposed |
| PROV-01..PROV-06 | Open | Platform-neutral |
| CAP-01..CAP-08 | Open | Platform-neutral; P4 blockers (CAP-04/05/07 before launch) |
| BOOK-01..BOOK-08 | Open | BOOK-06 retention now a PostgreSQL cleanup job |
| BKG §5.2 list | Open | — |
| ATT-01..ATT-09 | Open | ATT-07 recommendation: `actor_type` + `actor_id` |
| DATA-01 | Transformed | Relational schemas |
| DATA-02 public projections | Transformed | API DTO allowlists + discovery read model |
| DATA-03 direct read queries | Obsolete | No direct client reads |
| DATA-04 direct writes allowlist | Obsolete | No direct client writes |
| DATA-05 Storage paths | Transformed | S3 buckets/prefixes, presigned flow |
| DATA-06 retention | Open | — |
| DATA-07 Firestore indexes | Transformed | PostgreSQL indexes from query catalogue |
| DATA-08 backup/DR | Transformed | Managed PostgreSQL PITR |
| DATA-09 residency | Open | Drives P0-OD-22 |
| DATA-10 notification/outbox schema | Partially resolved 2026-11-30 (D-A7) | Minimal `outbox_events` table and in-process dispatcher implemented for authentication email. The notification schema and further event types remain open |
| API-01..API-06, API-08..API-10 | Transformed | REST transport |
| API-07 versioning | Partially resolved by directive | `/api/v1`; deprecation window still open |
| OPS-01 toolchain | Transformed | New stack pinning in P1 |
| OPS-02, OPS-03 | Transformed | Validate against PostgreSQL |
| OPS-04, OPS-05, OPS-07 | Open | OPS-07 P4 blocker |
| OPS-06 supporting domains MVP | Open | Favorites in MVP? |
| PRD §14 Q1 auth methods | Partially resolved | Management Dashboard: Email + Password, Google; OTP deferred (`OPEN_DECISIONS.md` §2.1 item 8). Customer Mobile methods remain open (A6) |
| PRD §14 Q2 manual provider approval | Resolved (approved earlier) | Yes |
| PRD §14 Q13 languages | Resolved by directive (CF-11) | Currencies remain BOOK-05 |
| PRD §14 Q14 Admin/Super Admin app | Resolved (ADR-0002) | Platform Admin Dashboard independent from Provider Dashboard; one Flutter Web app for now |
| PRD §14 others (Q3–Q12, Q15) | Open or covered by CAP/BOOK/ATT items | — |

## 6. Phase 1 authentication decisions (owner approval, 2026-11-30)

Source review: [`docs/phase-1/02-identity-providers-readiness-review.md`](../phase-1/02-identity-providers-readiness-review.md) (Batch 1). The owner approved the recommended Batch 1 decisions on 2026-11-30. They are **[APPROVED]**. Implementation: `backend/packages/modules/identity`, `backend/apps/management_api/src/auth`, contract `backend/contracts/openapi/v1/management/paths/auth.yaml`.

| ID | Decision [APPROVED 2026-11-30] |
|---|---|
| **R-01** | The `identity` module is allowed in Phase 1, strictly limited to users, credentials, external identities, sessions, refresh tokens, email verification, password reset and authentication. No platform roles, provider memberships, permissions or provider management. |
| **R-05** | Refresh transport is bound to the surface, never to client detection. Customer API: refresh token in the request and response body; never cookies. Management API: HttpOnly cookie only; the refresh token never appears in a response body. |
| **D-A1** | The Management Dashboard and the API are always same-site (same origin, or subdomains of one registrable domain). Cross-site cookie authentication is prohibited. Cookie: `HttpOnly`, `Secure` in production, `SameSite=Strict`, host-only (no `Domain`), `Path=/api/v1/management/auth`. Exact `Origin` validation and a required custom CSRF header (`X-CSRF-Protection: 1`) on cookie-authenticated operations. Localhost development is supported through explicit configuration (`MANAGEMENT_COOKIE_SECURE=false`, rejected in staging and production) and tests. Hosting (P0-OD-22) only chooses domain names. |
| **D-A2** (IP-01) | Email and password registration on both surfaces, creating one account. New accounts receive only the default Customer role. Email verification is required before provider applications or privileged access. A Google-verified email counts as verified. Password reset uses hashed, single-use, expiring tokens, does not reveal whether an account exists, and revokes all active sessions. |
| **D-A3** | Suspended and Disabled accounts cannot sign in or refresh. Suspending or disabling an account revokes all its active sessions. Credentials are verified before an account-state error is returned. |
| **D-A4** | Asymmetric JWT signing with `kid`; surface-specific audiences; claims `sub`, `sid`, `aud`, `authz_ver`, `amr`, `auth_time`; never roles or permissions. Opaque, hashed, rotating refresh tokens with reuse detection. Configurable defaults: access token 10 minutes on both surfaces; Customer refresh idle 30 days, absolute 90 days; Management refresh idle 12 hours, absolute 7 days. |
| **D-A5** (IP-02) | Google identities are never merged automatically with existing accounts. A matching email returns a specific error (`account_exists_with_different_method`) and the user authenticates with the existing method. |
| **D-A7** | A minimal PostgreSQL transactional outbox for authentication email. Its dispatcher runs in-process with `SKIP LOCKED`, retries, backoff, leases and idempotent processing. No separate processed-events table unless the implementation demonstrably requires it (it did not: the event id is the consumer's deduplication key). Mailpit locally; the production email provider stays configurable. |

### 6.1 Implementation choices within the approved decisions

These follow from the decisions above. They are recorded so they are not mistaken for new rules, and each can be revisited without reopening a decision.

- **Signing algorithm:** EdDSA (Ed25519), within D-A4 "asymmetric". Only the current key verifies; previous keys by `kid` are added when key rotation is operated (OPS-05).
- **Session check on every request:** the access-token verifier also checks that the session is active and the account is Active, so sign-out, password reset and suspension take effect at once rather than at token expiry.
- **Sign-up does not reveal account existence:** it always answers 202 and creates no session. The owner of an existing account receives a notice email instead. This applies the D-A2 non-disclosure intent to sign-up.
- **Google sign-in creates an account only for a Google-verified email**, so nobody can claim an address they do not control.
- **Password reset is offered only to accounts that have a password.** It never adds a password to a Google-only account, which would amount to linking.
- **CSRF header scope:** required on every Management operation that sets, reads or clears the refresh cookie (sign-in, Google sign-in, refresh, sign-out). This also covers login CSRF.
- **Strict reuse detection:** two concurrent refreshes with the same token count as reuse and revoke the session. The dashboard must serialize refresh across tabs.
- **Outbox payload secrets** (email tokens) are removed from the payload once the event is done or dead.
- **Email language** follows `Accept-Language` (Arabic or English, the existing locales).
- **Not implemented in Phase 1:** rate limiting and abuse controls on authentication routes (API-09). They are needed before public launch.

### 6.2 Recording-only conflicts resolved (R-02 to R-08)

| ID | Resolution | Where recorded |
|---|---|---|
| R-02 | The `Owner` membership is the authoritative ownership source (`OPEN_DECISIONS.md` §2.1 item 6). Only the retention of `ownerUserId` and the transfer mechanics stay open (AUTH-04). | Notes in `DATA_MODEL.md` §4.3 and `SECURITY_RULES.md` §4.2 |
| R-03 | Admin delegation is resolved at principle level by D-07 (ADR-0003 item 6). Only the workflow stays open (AUTH-06). | Note in `SECURITY_RULES.md` §4.3 |
| R-04 | Under ADR-0001 and ADR-0004 the backend is the authentication provider. Credentials are kept in separate identity tables, never on the user row. | Note in `DATA_MODEL.md` §4.1 |
| R-05 | Approved as a decision (above). | ADR-0004; contracts |
| R-06 | ADR-0006 wins: one process. The outbox dispatcher runs in-process; there is no worker process and no Redis. | Note in [04](04-target-backend-architecture.md); ADR-0006 |
| R-07 | ADR-0006 wins: routes are `/api/v1/{customer,management}/...`. The provider-context path under `/management/providers/` stays open (A3). | Note in [07](07-api-contract-strategy.md) §2 |
| R-08 | The infrastructure bullets of `BACKEND_ARCHITECTURE.md` §22 are superseded; its domain bullets stay. | ADR-0001 superseded list |

R-09 (the amended Phase 2 gate list) and R-10 (process-wide CORS credentials) were not part of Batch 1. R-10 remains harmless: the Customer API never sets or reads cookies, and `CORS_ORIGINS` is an exact allowlist.

### 6.3 Deferred to Phase 2 (not decided)

Everything in Tier B of the readiness review stays **[OPEN]** and outside Phase 1 scope:
- D-B1 (A3, Organization mapping);
- D-B2 (AUTH-01, platform roles);
- D-B3 (AUTH-06, bootstrap and independent approval);
- D-B4 (AUTH-02, permission catalogue);
- D-B5 (AUTH-03, memberships, including gap IP-03 on how members join);
- D-B6 (PROV-01, application lifecycle);
- D-B7 (AUTH-11, context);
- D-B8 (AUTH-04, ownership);
- D-B9 (AUTH-05, links);
- D-B10 (PROV-05, verification documents);
- D-B11 (AUTH-08, MFA);
- D-B12 (ATT-07 and admin-command idempotency);
- D-B13 (the rest of AUTH-07);
- the amended Phase 2 gate list (R-09).

A6 (Customer sign-in methods, Batch 2) is still open. It blocks only the Customer authentication contract.

