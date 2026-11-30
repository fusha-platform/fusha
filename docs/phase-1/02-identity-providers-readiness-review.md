# Phase 1 — Identity & Providers Implementation Readiness Review

**Date:** 2026-11-30
**Status:** Closed 2026-11-30. The owner approved Batch 1 (R-01, R-05, D-A1, D-A2, D-A3, D-A4, D-A5, D-A7); the recording fixes R-02 to R-08 are applied. Decisions are recorded in `docs/phase-0/16-open-decisions-register.md` §6 and ADR-0004. Tier B (Phase 2) items and A6 remain open. The body below is the review as written and is kept unchanged.
**Scope:** The decisions that block (1) freezing the authentication contract, which is the remaining Phase 1 auth-core work, and (2) starting Identity & Providers, which is Phase 2 in `docs/phase-0/11-product-roadmap.md` §2 and step 2 of BMS-R05 (`OPEN_DECISIONS.md` §14.1).
**Inputs:** ADR-0001 to ADR-0006; `docs/backend/OPEN_DECISIONS.md` (§2, §3, §10, §14, §16, §17); `docs/backend/DATA_MODEL.md` §4–§6, §11; `docs/backend/BACKEND_ARCHITECTURE.md` §4, §6, §15.6, §22; `docs/backend/SECURITY_RULES.md` §4, §9, §12; `docs/backend/API_CONTRACTS.md` §4; `docs/phase-0` 04, 05, 07, 11, 16, 17, 18; `docs/phase-1/01-foundation-report.md`; `backend/contracts/openapi/v1/**` and `backend/contracts/errors/error-codes.yaml`; `backend/packages/shared/src/platform/app.setup.ts`.

**Labels:** [APPROVED] is an approved decision with its record. [OPEN] is an undecided item. [REC] is this review's recommendation, which is not approved until the owner says so. **IP-xx** is a gap found in this review that the registers do not yet list. These are proposed register entries, not decisions.

---

## 1. Summary

1. **The authentication contract cannot be frozen yet.** Six items block it. Five are small and can be closed now without choosing a host: the web cookie and CSRF model (ADR-0004 "Still open"), the account-creation and email-verification policy (IP-01, which is unrecorded), how sign-in treats Suspended and Disabled accounts (part of AUTH-07), token and session parameters (P0-OD-05, AUTH-09), and how a Google sign-in that matches an existing email is handled (IP-02). Customer sign-in methods (A6) block only the Customer surface.
2. **The web-cookie decision does not need the hosting decision.** [REC] Decide the *constraint* now: the Management Dashboard and the API are always served from the same site. Hosting (P0-OD-22) then only picks domain names, which are configuration, not contract. This removes the main Phase 1 blocker recorded in `01-foundation-report.md` §3.
3. **Identity & Providers is blocked by A3 first.** A3 decides the shape of AUTH-03, AUTH-05, AUTH-11, PROV-01, branches and the provider route path (ADR-0006 "Still open"). Nothing provider-side should be designed in detail before it.
4. **The roadmap's Phase 2 gate list is incomplete.** `11-product-roadmap.md` §2 lists AUTH-01..06, AUTH-11, PROV-01 and PROV-05. Approved principles make more items prerequisites for Phase 2 features: MFA policy (AUTH-08) for any Platform Admin operation, the audit actor representation (ATT-07) for the required audit rows, the outbox schema (DATA-10) and the admin-command idempotency rule (API-04) for atomic provider approval. See R-09.
5. **One approved-principle interaction needs an owner decision:** the independent prior approval rule (ADR-0003 items 5 and 7) cannot be met while only one Super Admin exists. This must be settled inside AUTH-06 (bootstrap). See D-B3.
6. **Ten documentation conflicts** were found (§3). None changes a rule. Two need a short owner confirmation (R-01, R-05). The rest are recording fixes.

---

## 2. Current state (facts)

| Area | State | Reference |
|---|---|---|
| Backend | One process, two surfaces. Global fail-closed authentication guard. No Prisma models. No business modules. | ADR-0006 §2–§3; `backend/prisma/schema.prisma` (0 models); `backend/packages/modules/README.md` only |
| Auth contract | Drafts only (`x-status: draft`): sign-in, Google, refresh, sign-out, me, mounted under both surface prefixes | `backend/contracts/openapi/v1/shared/paths/auth.yaml` |
| Missing from the draft contract | Sign-up, email verification, password reset, MFA challenge, Google account linking, and the web cookie transport for refresh | Same file; `17-phase-1-readiness-checklist.md` C7 expects sign-up |
| Error registry | Generic codes only. No auth or domain codes. | `backend/contracts/errors/error-codes.yaml` |
| CORS | `credentials: true`, origins from `CORS_ORIGINS`, applied process-wide (both surfaces) | `backend/packages/shared/src/platform/app.setup.ts:21` |
| Flutter | `ApiClient` with an `AccessTokenProvider` seam; no session storage | `01-foundation-report.md` §1.D |
| Old auth branch | `feature/management-dashboard-auth-session` exists, unmerged, untouched (A9) | `OPEN_DECISIONS.md` §16.3 |

---

## 3. Documentation conflicts and reconciliation

Each row says which source wins under the existing precedence: accepted principles in `OPEN_DECISIONS.md` and the ADRs over older draft text. None of these silently changes a rule.

| ID | Conflict | Sources | Reconciled position | Owner action |
|---|---|---|---|---|
| **R-01** | Is the `identity` module allowed in Phase 1? `architecture.md` says "Create a module only when its gate is approved". `OPEN_DECISIONS.md` §16.3 says A3 must be resolved "before Identity & Providers implementation". The roadmap puts auth core (users, credentials, sessions) in **P1** and roles and providers in **P2**. | `.claude/rules/architecture.md`; `OPEN_DECISIONS.md` §16.3; `11-product-roadmap.md` §2 (P1, P2); `17` C8 | Auth core does not depend on A3, roles or permissions. [REC] Allow `identity` in Phase 1 for users, credentials, sessions and refresh tokens only. Platform roles, memberships and permissions stay Phase 2. | **Confirm** (yes/no) |
| **R-02** | Ownership authority. `DATA_MODEL.md` §4.3 and `SECURITY_RULES.md` §4.2 say the authoritative owner source is "not yet defined". `OPEN_DECISIONS.md` §2.1 item 6 (accepted) says the `Owner` membership is authoritative and `ownerUserId` is a helper at most. | as listed | The accepted principle wins. Only the *retention* of `ownerUserId` and the transfer mechanics remain open (AUTH-04). | Recording fix only |
| **R-03** | `SECURITY_RULES.md` §4.3 calls admin delegation "unresolved". D-07 (ADR-0003 item 6) resolved it at principle level. | `SECURITY_RULES.md` §4.3; `OPEN_DECISIONS.md` §16.2 | D-07 wins. Delegation *workflow* stays open under AUTH-06. | Recording fix only |
| **R-04** | `DATA_MODEL.md` §4.1: "credentials must be managed by the authentication provider, not stored in User documents". Under ADR-0001 and ADR-0004 the backend is the provider. | `DATA_MODEL.md` §4.1; ADR-0004 | The intent is kept: credentials go in separate identity tables, never on the user row, as `05-database-domain-mapping.md` §4 already shows. | Recording fix only |
| **R-05** | Refresh transport. The shared `AuthSession.refreshToken` says "mobile only" and `RefreshRequest` says web uses a cookie. Both drafts are mounted on both surfaces. Under ADR-0006 the Customer surface serves only Customer Mobile and the Management surface serves only the Flutter Web dashboard. | `contracts/openapi/v1/shared/components.yaml` (`AuthSession`, `RefreshRequest`); ADR-0002; ADR-0006 §3 | [REC] Bind the transport to the **surface**, not to client detection. Management uses the cookie only and never returns a refresh token in a body. Customer uses the body only and never sets a cookie. This needs per-surface response schemas for sign-in and refresh. | **Confirm** with D-A1 |
| **R-06** | Process model. Phase 0 (`04` §1, `17` C5) planned `api` + `worker` processes. ADR-0006 approved one process. The outbox dispatcher is needed for auth emails and for provider approval. | `04` §9; ADR-0006 §2; `01-foundation-report.md` §4 | ADR-0006 wins. The outbox dispatcher runs inside the single process, using PostgreSQL `SKIP LOCKED`. No second process and no Redis (P0-OD-04). | Recording fix only |
| **R-07** | Route shapes. `07-api-contract-strategy.md` §2 uses `/api/v1/auth`, `/api/v1/me` and `/api/v1/providers/{providerType}/{providerId}`. | `07` §2; ADR-0006 §3 | ADR-0006 wins: `/api/v1/{customer,management}/...`. The provider-context path under `/management/providers/` stays open (A3). | Recording fix only |
| **R-08** | `BACKEND_ARCHITECTURE.md` §22 (Phase 1 and Phase 2 lists: Functions project, Admin SDK, Emulator) is still Firebase-specific and is not in ADR-0001's superseded list. §6.1 *is* listed. | ADR-0001 "Superseded statements" | Treat §22's infrastructure bullets as superseded and keep its domain bullets. | Add §22 to the superseded list |
| **R-09** | The Phase 2 gate list is incomplete. `11` §2 lists AUTH-01..06, AUTH-11, PROV-01 and PROV-05. But: MFA is mandatory for Admin and Super Admin (`OPEN_DECISIONS.md` §2.1 item 8), and that needs AUTH-08 / P0-OD-06. Every sensitive action writes an audit row (ADR-0003 Consequences), and that needs ATT-07. Atomic, idempotent approval with an outbox event (§3.1 item 9) needs DATA-10 (outbox subset) and API-04 (admin-command idempotency). AUTH-05 is "Blocking" in §2.2 but is absent from the list. | as listed | Add AUTH-08, ATT-07, DATA-10 (subset) and API-04 (admin commands) as Phase 2 gates. Handle AUTH-05 by a scope decision (D-B9). | **Approve** the amended gate list |
| **R-10** | CORS `credentials: true` applies to the Customer surface too, which has no browser client. | `app.setup.ts:21` | Harmless while `CORS_ORIGINS` is an exact allowlist. Revisit when D-A1 is implemented. | None |

---

## 4. Decisions to close, in priority order

Format per item: question, references, dependencies, options, recommendation [REC], and implementation consequences. "Needed by" names the work that the item blocks.

### Tier A — Blocks the authentication contract freeze (remaining Phase 1 work)

#### D-A1 — Web refresh cookie, CSRF, SameSite and domain layout · Needed by: Management auth contract freeze

- **References:** ADR-0004 decision 6 and "Still open"; P0-OD-07 (`16` §1, §4); `18` §1 P0-OD-07(b); `04` §5 (web token storage); `01-foundation-report.md` §3.
- **Depends on:** R-05. It does **not** depend on P0-OD-22 if option (b) or (a) below is adopted as a constraint.
- **Options:**
  - (a) **Same origin.** The dashboard host reverse-proxies `/api/*` to the backend. No CORS is involved.
  - (b) **Same site, different subdomains** of one registrable domain, for example a dashboard subdomain and an API subdomain. CORS with credentials is limited to the exact dashboard origin.
  - (c) **Cross-site.** `SameSite=None` plus a CSRF token. Browsers that block third-party cookies break it.
- **[REC]** Adopt the rule "the Management Dashboard and the API are always same-site". (a) and (b) are both allowed. (c) is never allowed. Then fix:
  - Cookie: `HttpOnly; Secure; SameSite=Strict`, host-only (no `Domain` attribute), `Path` limited to `/api/v1/management/auth`. `Max-Age` equals the refresh lifetime (D-A4).
  - The access token is kept in memory only. On page load the dashboard calls refresh.
  - CSRF on cookie-authenticated endpoints (refresh, sign-out):
    - `SameSite=Strict`;
    - an `Origin` check against the exact allowlist;
    - a required custom request header, which forces a CORS preflight.
    No double-submit token is needed because every other endpoint uses the Bearer header.
  - Sign-out revokes the session and clears the cookie.
- **Consequences:**
  - Hosting (P0-OD-22) must meet the same-site rule. Domain names become deployment configuration.
  - Per-surface contract schemas (R-05).
  - Under (b), the Flutter web `ApiClient` must send credentials on refresh and sign-out only.
  - Local development uses `localhost` ports, which count as same-site. Secure-cookie behaviour on `http://localhost` must be checked in every browser the dashboard supports during implementation. This review did not check it.
  - New error codes for a missing or invalid CSRF header, registered before use.

#### D-A2 (IP-01) — Account creation, email verification and password reset · Needed by: auth contract freeze

- **Gap:** The roadmap's P1 exit says "a user can sign up" and `17` C7/C8 include sign-up, verification and reset. No approved rule says who may self-register, on which surface, or whether email verification is required. The draft contract has none of these operations.
- **References:** `11` §2 P1 exit; `17` C7–C8; `04` §5; D-13 and D-14 (`18` §2: one account, several roles); D-09 (profile is not onboarding); AUTH-06 ("bootstrap must not be exposed through public app registration").
- **Depends on:** P0-OD-16 (email provider; Mailpit locally is enough), a DATA-10 subset (an outbox row for mail), and A6 for the Customer surface.
- **Options:**
  - (a) Self-registration on both surfaces, creating the same single account. Email verification is required before privileged steps.
  - (b) Self-registration on Customer only. Dashboard users sign in with an account created on mobile, or are invited.
  - (c) Self-registration on Management only, for provider applicants.
- **[REC]** (a). Email + Password sign-up creates an ordinary account (implicit `Customer` platform role, AUTH-01). Email verification is required before submitting a ProviderApplication and before any platform role or membership becomes active. A Google sign-in with `email_verified` counts as verified. Sign-up never grants a role. Password reset uses a single-use hashed token with an expiry and does not reveal whether the account exists.
- **Consequences:** New contract operations: sign-up, verify email, resend verification, request reset, confirm reset. New error codes. The first outbox table is needed in Phase 1 (with D-A7). The rule that a password reset revokes all sessions must be confirmed (AUTH-07).

#### D-A3 — Sign-in and refresh for `Suspended` and `Disabled` accounts (AUTH-07, contract subset) · Needed by: auth contract freeze

- **References:** AUTH-07 (`OPEN_DECISIONS.md` §2.2); §2.1 item 7; ADR-0003 items 2 and 8; `SECURITY_RULES.md` §9; doc 16 §5 (AUTH-07 transformed: session revocation plus `authz_ver`).
- **Options:**
  - (a) Deny sign-in and refresh for both states.
  - (b) Allow `Suspended` to sign in with access limited to `me` and support routes; deny `Disabled`.
- **[REC]** (a). Suspending or disabling an account revokes all its sessions in the same transaction. Sign-in reveals the account state only *after* the credentials verify, so it cannot be used to discover accounts. Recovery and support flows stay open until launch.
- **Consequences:** Two error codes (names to be registered). An audited state-change operation with session revocation is a Phase 2 admin feature. Phase 1 needs only the read-side check.

#### D-A4 — Token and session parameters (P0-OD-05; AUTH-09 as transformed) · Needed by: auth implementation (not the wire contract)

- **References:** ADR-0004 items 2 and 7; `04` §5 (claims, revocation); doc 16 §5 (AUTH-09 becomes a JWT-claims policy, AUTH-10 is obsolete).
- **[REC]**
  - Access token: about 10 minutes, asymmetric (EdDSA or ES256) with a `kid` for key rotation.
  - Claims: `sub`, `sid`, `aud`, `authz_ver`, `amr`, `auth_time`. No roles, memberships or permissions. Claims are hints only (§2.1 item 9).
  - **Audience bound to the surface** (`customer` or `management`), so a token from one surface is rejected by the other. This applies the ADR-0006 surface separation to tokens.
  - Refresh token: opaque and stored as a hash, with idle and absolute lifetimes. The owner should set the values; Admin sessions may be shorter.
- **Consequences:** Signing-key storage and rotation need a secrets source before production (OPS-05). Clients never parse the token.

#### D-A5 (IP-02) — Google sign-in when the email matches an existing account · Needed by: auth contract freeze

- **References:** `auth.yaml` `signInWithGoogle` description (no automatic merge; linking is "not yet specified"); `04` §5.
- **[REC]** Never merge automatically. When the email collides, return a specific error code that tells the user to sign in with their existing method. Linking becomes a separate authenticated operation, which may come after Phase 1.
- **Consequences:** One error code. A table for external identities.

#### D-A6 — Customer Mobile sign-in methods (A6) · Needed by: Customer auth contract only

- **References:** ADR-0004 "Still open"; `OPEN_DECISIONS.md` §16.3; `18` D-10 (the owner brief mentions Email + Password and Google generally).
- **[REC]** Freeze the Management auth contract first. The Customer auth operations stay draft until A6 is decided. If the same methods are approved, the shared path items are reused unchanged apart from R-05.

#### D-A7 — Minimal outbox and email delivery for auth (DATA-10 subset, P0-OD-16) · Needed by: D-A2 implementation

- **References:** DATA-10; BMS-R02 and §14.2 ("Outbox reliability from the beginning"); R-06; P0-OD-16.
- **[REC]** One `platform` outbox table with a unique event id, type, payload, status, attempts and timestamps, plus a processed-events table. The dispatcher runs in-process (R-06). Mailpit is used locally. Choosing the production email provider waits for hosting.
- **Consequences:** The first platform tables. Integration tests against PostgreSQL.

#### D-A8 — A9: port the old dashboard auth branch · Needed by: dashboard sign-in task (C10)

Approved approach (`18` §4 A9): port the Firebase-independent parts into a new branch and leave the old branch untouched. No new decision is needed. It is listed here because it follows D-A1 to D-A5. Keep `ProviderType` provisional until A3.

### Tier B — Phase 2 gates (Identity & Providers)

#### D-B1 — A3: how Organization maps onto Business, Organizer, Membership and Branch · Highest priority for Phase 2

- **References:** `OPEN_DECISIONS.md` §16.3; CF-06 (`16` §3); `18` §1 CF-06 and §4 A3; `DATA_MODEL.md` §4.3–§4.5, §5.1–§5.3, §6.1; ADR-0006 "Still open".
- **Blocks:** AUTH-03, AUTH-05, AUTH-11, PROV-01, the branches design, the provider route path, and the `ProviderType` on the old branch.
- **Options:**
  - (a) "Organization" is the umbrella name. `Business` and `Organizer` stay separate entities with separate membership tables. Branches stay Business-only unless the owner extends them.
  - (b) One `Organization` entity with a type attribute (`Business` or `Organizer`). One membership model scoped to one organization. Branches belong to an organization, and a per-type policy decides who may have branches. Per-type permission ceilings and verification requirements.
  - (c) Another mapping the owner specifies.
- **[REC]** (b). Reasons:
  - The owner's definition (members, roles, branches) does not depend on type.
  - `ProviderApplication` already carries `providerType` + `providerId`, a single typed reference.
  - One membership and permission engine serves AUTH-11 context switching.
  - Provider routes become `/api/v1/management/providers/{providerId}/...`, with the type resolved on the server.

  This is a recommendation, not a decision. (b) requires rewording `DATA_MODEL.md` §4.4 ("BusinessMembership and OrganizerMembership must not be conflated"). The invariant that sentence protects is that no access crosses providers. Under (b) it is kept because every membership is scoped to exactly one organization and evaluated against that organization's type ceiling. The owner must accept that rewording explicitly. These approved rules hold under every option:
  - Organizer approval is separate.
  - An independent Organizer never needs a Business.
  - An association grants no implicit access.
- **Consequences:**
  - Under (a): two membership tables and two permission ceilings, and AUTH-05 links Business and Organizer.
  - Under (b): one table set, and AUTH-05 becomes a link between two organizations.
  - Either way: update `DATA_MODEL.md` §4–§6, `05` §4 and §8, and the ADR-0006 path note.

#### D-B2 — AUTH-01: PlatformRole schema and lifecycle

- **References:** AUTH-01; `DATA_MODEL.md` §4.2; `05` §4 (`identity.platform_role_assignments`, Blocked); ADR-0003 items 1, 3, 6, 7 and 10.
- **[REC]**
  - `Customer` is implicit and has no assignment row.
  - `Admin` and `Super Admin` are assignment rows with status, grantor, independent approver, timestamps and revocation fields. History is append-only.
  - Super Admin may manage Admin assignments. Admin may not grant platform roles.
  - Whether Super Admin automatically includes every Admin permission is for the owner to state. The recommendation is yes for operational permissions and no for bypassing the ADR-0003 safeguards.
- **Depends on:** D-B3 and D-B4.

#### D-B3 — AUTH-06: Super Admin bootstrap, break-glass, and its interaction with independent approval

- **References:** AUTH-06; D-05 and D-06 (`OPEN_DECISIONS.md` §16.2); ADR-0003 items 4, 5 and 7; `SECURITY_RULES.md` §4.3; doc 16 §5 ("bootstrap via CLI or a one-time migration task, never public registration").
- **Interaction found in this review:** Granting a sensitive role requires *independent* prior approval, and the requester cannot be the approver. With one Super Admin, no second Super Admin can ever be granted through the product.
- **Options:**
  - (a) A one-time CLI bootstrap creates **two** Super Admins, each with MFA enrollment required before first use.
  - (b) Bootstrap one. The first further grant is approved out of band by an operator and recorded with a system actor.
  - (c) Until two Super Admins exist, sensitive grants are possible only through the bootstrap CLI.
- **[REC]** (a). Break-glass is an audited CLI procedure that needs infrastructure access and two people. It is never an API route.
- **Consequences:** Needs ATT-07 (system actor) and AUTH-08 (MFA). The CLI is part of the server project, not a separate service.

#### D-B4 — AUTH-02: Phase 2 permission catalogue and the "high-impact" list

- **References:** AUTH-02; §2.1 items 4–5; D-06 and D-07; BMS-R07 and BMS-R08; `.claude/rules/backend.md` ("Do not invent permission identifiers").
- **[REC]** Approve a catalogue limited to the Phase 2 operations, and extend it phase by phase. The owner supplies the identifiers. The operations that need one:
  - Provider side: view and edit the provider profile; invite a member; change a member's role; suspend or revoke a member; manage branches; view the application.
  - Admin side: review applications (approve, reject, request changes); suspend or reinstate a provider; suspend, disable or reactivate an account; grant or revoke a platform role.
  - Also: default permission sets and ceilings per role and provider type.
  - Also: the list of **high-impact actions** that require separation of duties and independent prior approval (D-06). Recommended minimum: granting or revoking platform roles, reactivating a Disabled account, transferring ownership, and widening a membership's permissions beyond the role default.
- **Consequences:** The policy engine (`04` §6) can be built with a test-only catalogue before approval, but no production route ships without approved identifiers.

#### D-B5 — AUTH-03: membership roles and statuses (CF-07)

- **References:** AUTH-03; CF-07 (`16` §3); `DATA_MODEL.md` §4.3–§4.4; `SECURITY_RULES.md` §4.1.
- **Depends on:** D-B1.
- **[REC]** Use `Owner`, `Manager` and `Staff` for every provider type, and the statuses `Pending`, `Active`, `Suspended` and `Revoked`. The personas "Business Owner" and "Organizer" (PRD §4) are not role names. Ceilings may differ per type.
- **Owner confirmation needed:** keep `Manager` or not.
- **Gap IP-03:** how a member joins (invite to an existing account, invite by email before sign-up, expiry, acceptance) is not specified anywhere. It is part of this decision.

#### D-B6 — PROV-01: application → provider → Owner membership lifecycle

- **References:** PROV-01; §3.1 items 1, 8 and 9; D-04; `DATA_MODEL.md` §5.1–§5.3; `05` §8.
- **Overlap found:** `ProviderApplication.status` and `Business/Organizer.approvalStatus` both contain `Draft`, `Pending Review`, `Approved` and `Rejected`.
- **Options:**
  - (a) The provider record is created **at approval**, in one transaction: application `Approved`, provider record, active `Owner` membership for the applicant, audit row and outbox event. The provider status then tracks only post-approval states.
  - (b) The provider record is created in `Draft` when the application is created, and its status mirrors the application.
- **[REC]** (a). It cannot produce partial states, retries cannot create duplicates, and it matches §3.1 item 9. Also: at most one open application per applicant and type; `Changes Requested` reopens the same application; `Rejected` allows a new application (cooldown, if any, set by the owner); `Withdrawn` is terminal.
- **Owner confirmation needed:**
  - Is the applicant always the initial Owner?
  - Under (a), are the provider-level `Draft` and `Pending Review` statuses kept for later re-verification, or unused?

#### D-B7 — AUTH-11: context representation

- **References:** AUTH-11; §2.1 item 11; ADR-0002 Consequences; ADR-0006 §3.
- **Depends on:** D-B1.
- **[REC]**
  - The context is the provider id in the route.
  - The server keeps no "selected context" state.
  - A `me`-scoped query lists the caller's active memberships for the context switcher.
  - Every provider route resolves the real owning provider of the target resource and rejects a mismatch with a response that does not reveal whether the resource exists.

#### D-B8 — AUTH-04: ownership transfer and `ownerUserId`

- **References:** AUTH-04; §2.1 item 6; R-02.
- **[REC]**
  - Do not store `ownerUserId`. The `Owner` membership is the only source.
  - Phase 2 enforces "the last active Owner cannot be removed".
  - The atomic transfer operation may come later, if the owner agrees to that scope.

#### D-B9 — AUTH-05: OrganizerBusinessLink (scope decision)

- **References:** AUTH-05; `DATA_MODEL.md` §4.5.
- **Depends on:** D-B1.
- **[REC]** Leave links out of Phase 2. With no link there is no cross-provider access, which is the safe default the principles require. Design the link after A3.

#### D-B10 — PROV-05: verification documents (scope decision)

- **References:** PROV-05; §3.1 item 6; `11` §2 P2 ("or scoped down").
- **Depends on:** P0-OD-17 (object storage), DATA-05 (transformed), DATA-06 (retention).
- **Options:**
  - (a) Full document upload in Phase 2.
  - (b) Phase 2 applications without uploads, with requirements configurable per type and country and set to none for the first market.
  - (c) Uploads with local MinIO only until hosting is chosen.
- **Recommendation:** none until the owner states the verification requirement for Palestine. If uploads are required, hosting and storage become a Phase 2 gate.

#### D-B11 — AUTH-08 and P0-OD-06: MFA policy for Admin and Super Admin

- **References:** AUTH-08; §2.1 item 8; `BACKEND_ARCHITECTURE.md` §15.6; ADR-0006 §3 (MFA attaches to the admin surface).
- **[REC]**
  - TOTP plus hashed recovery codes. WebAuthn later. No SMS.
  - Enrollment is required before the first privileged request.
  - Step-up freshness (`auth_time`, `amr`) is checked for every high-impact action in D-B4.
  - MFA for provider Owners is optional at first.
- **Consequences:** Adds MFA challenge operations to the Management contract. It does not affect the Customer surface.

#### D-B12 — ATT-07, DATA-10 and API-04: audit actor, outbox and admin-command idempotency (R-09)

- **[REC]**
  - Audit uses `actor_type` + `actor_id`, as already recommended in doc 16 §5.
  - The outbox from D-A7 is reused.
  - Admin state-changing commands (approve, reject, suspend) require an `Idempotency-Key` and use the shared idempotency table (`05` §4).
  - Key format and retention follow BOOK-06 once decided. Until then, an interim rule for admin commands only.
- **Consequences:** `audit` and `platform` tables are created before the first provider table.

#### D-B13 — AUTH-07 (remainder)

- **[REC]**
  - Suspending a membership does not end the session. It bumps `authz_ver` so the next request re-evaluates.
  - Suspending or disabling an account revokes its sessions (D-A3).
  - Reactivating a Disabled account is a high-impact action (D-B4).

### Deferred (not Phase 2 blockers)

- **PROV-04** (public provider fields): before public provider profiles in Phase 3.
- **PROV-02, PROV-03, PROV-06**: Phase 3.
- **AUTH-10**: obsolete (doc 16 §5).
- **API-08** pagination: before the first list endpoint, which is the Phase 2 admin application queue. Decide it together with D-B4.
- **D-09** profile-completion fields: decide when the profile endpoint is drafted.

---

## 5. Dependency order

```text
R-01 confirm ──► D-A1 cookie/CSRF (+R-05) ─┐
                 D-A2 sign-up/verify ──────┤
                 D-A3 suspended sign-in ───┼─► Management auth contract freeze ─► auth core (C8) ─► A9 port + dashboard sign-in (C10)
                 D-A4 token params ────────┤
                 D-A5 Google collision ────┘
                 D-A7 outbox subset ─► D-A2 implementation
                 D-A6 (A6) ─► Customer auth contract freeze

D-B1 (A3) ─► D-B5 AUTH-03 ─► D-B4 AUTH-02 (per-type ceilings)
          ├► D-B6 PROV-01
          ├► D-B7 AUTH-11 (route path)
          └► D-B9 AUTH-05 (scope)
D-B2 AUTH-01 ◄─► D-B3 AUTH-06 ─► needs ATT-07 (D-B12), AUTH-08 (D-B11)
D-B4 AUTH-02 ─► every Phase 2 route
D-B10 PROV-05 ─► P0-OD-17, DATA-05, DATA-06 (only if uploads are in scope)
P0-OD-22 hosting ─► domain names only (after D-A1 constraint)
```

## 6. Proposed closure batches

| Batch | Items | Unblocks |
|---|---|---|
| **1 (now)** | R-01, D-A1 (+R-05), D-A2, D-A3, D-A4, D-A5, D-A7 | Management auth contract freeze, then auth core and dashboard sign-in (end of Phase 1) |
| **2** | D-A6 (A6) | Customer auth contract |
| **3** | D-B1 (A3), R-09 gate list, D-B9 and D-B10 scope choices | Phase 2 design |
| **4** | D-B2, D-B3, D-B5, D-B6, D-B7, D-B8, D-B11, D-B12, D-B13 | Phase 2 schemas and contracts |
| **5** | D-B4 Phase 2 permission catalogue | Phase 2 routes |

Recording-only fixes (R-02, R-03, R-04, R-06, R-07, R-08) can go in one docs PR when the owner permits edits to the authoritative documents. Proposed new register entries IP-01, IP-02 and IP-03 are added to `docs/phase-0/16-open-decisions-register.md` (or its Phase 1 successor) only after approval.

## 7. What this review did not do

- It did not implement authentication, identity tables, sessions, provider modules or business features.
- It did not edit any contract, ADR, register, schema or code. It did not touch branches.
- It did not choose hosting, an email provider or object storage.
- It did not check browser cookie behaviour on `localhost` (noted under D-A1).
- Nothing was committed or pushed.
