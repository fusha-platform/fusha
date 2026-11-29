# 18 — Decision Reconciliation Review

**Status:** Review report for owner. It changes no other document.
**Date:** 2026-11-29
**Inputs:** the owner's list of established product decisions (reconciliation request, 2026-11-29); Phase 0 documents 01–17 and drafts; authoritative sources in `docs/product` and `docs/backend`; branch `feature/management-dashboard-auth-session` (read-only).

**Evidence rule used here:** an owner statement counts as approval. Repository text counts as recorded approval. If the owner states a decision as approved and the repository does not record it, the decision is **approved but unrecorded**. The fix is to update the documentation, not to ask for approval again. Nothing below adds approval history that the owner did not state.

Classification codes (from the review request):
**1** Already approved, must be preserved · **2** New decision requiring approval · **3** Recommendation that can be deferred · **4** Conflict caused by outdated documentation · **5** Incorrect or unsupported finding that needs correction.

---

## 1. Reconciliation of the ten items in `16-open-decisions-register.md` §1

| Item | Phase 0 framing | Repository evidence | Owner statement | Class | Reconciled position |
|---|---|---|---|---|---|
| **CF-01** Stack | Framed as a question: "Supersede Firebase-first…?" | `OPEN_DECISIONS.md` §12 ("Backend direction: Firebase-first Modular Monolith, TypeScript, Cloud Functions Gen 2, Cloud Firestore"); `BACKEND_ARCHITECTURE.md` §2.1–§2.2 | Stack is final: NestJS, modular monolith, REST, PostgreSQL, Prisma, OpenAPI; Firebase only for FCM | **4** (+**5** for the framing) | The stack is approved and is not up for approval. The repository documents are outdated. What remains open is **how** to update them: an ADR plus "superseded" banners, or rewriting the affected sections. |
| **CF-03** Dashboards | Recommended "one app, two contexts". Doc 06 line 149 says the brief's "separate" is "read as separate areas… within the one app". | `OPEN_DECISIONS.md` line 372: "Management Dashboard is one Flutter Web app with separate Provider and Platform Admin logical contexts". Line 385 (BMS-R03) names "Customer App, Provider Dashboard, and Platform Admin Dashboard" as separate product surfaces. `BACKEND_ARCHITECTURE.md` line 455 repeats the one-app wording. | "Provider Dashboard and Platform Admin Dashboard are independent dashboards with separate permissions and responsibilities." | **1** for the separation; **2** for the deployment unit; **5** for doc 06 line 149 | **Approved and preserved:** the two dashboards are independent, with separate permissions, responsibilities, navigation and authorization. **Not decided by the owner's statement:** whether "independent" means separate deployable applications. The repository records one Flutter Web app with two contexts, so that remains the recorded decision unless the owner changes it. Doc 06 line 149 silently reinterpreted the owner's wording and must be corrected (§3). |
| **CF-05** Authorization safeguards | Labelled [DIRECTIVE], "not yet recorded", proposed for ADR-0003 | Partly recorded:<br>• Permission ceiling for provider memberships: `OPEN_DECISIONS.md` line 29 (AUTH principle 4).<br>• No self-elevation: lines 237 and 385; `API_CONTRACTS.md` line 159.<br>• Last Super Admin: listed only as an open item inside AUTH-06 (line 47).<br>• Disabled-state enforcement: open in AUTH-07 (line 48).<br>• Admin delegation: "unresolved" in `SECURITY_RULES.md` line 104.<br>Not found anywhere: separation of duties, independent prior approval for sensitive grants, explicit reactivation of Disabled accounts, profile completion vs onboarding. | All six are established decisions | **1** (principles) + **4** (repository incomplete) | **Approved and preserved.** No approval is needed for the principles. The work is to record them in the source documents. Their **operating detail** stays open under the existing items AUTH-06, AUTH-07 and AUTH-08, plus a new detail item for the approval workflow: which actions need a second approver, the approver eligibility rules, and the expiry window. |
| **CF-06** Organization | Recommended "Organization" as an umbrella term and called a new Organization entity "not recommended without new evidence" | `DATA_MODEL.md` §4–§6: Business and Organizer are separate provider entities with separate memberships. Line 391: "A Branch belongs to exactly one Business". No "Organization" entity exists; "organization" appears only in PRD §4.4 prose. | "The Organization model is an independent organization with members, roles, and branches." | **4** + **2** (mapping) + **5** (the "not recommended" stance) | The owner's statement is the evidence the Phase 0 text said was missing, so the "not recommended" stance must be withdrawn. The repository does not say how "Organization" maps onto Business and Organizer. That mapping is a genuine owner decision (§4, A3). It affects the `providers` module, the `ProviderType` enum on the unmerged branch, route shapes (`/providers/{providerType}/{providerId}`), and whether Organizers can have branches. |
| **CF-07** Provider roles | Treat PRD actor types as personas and `Owner/Manager/Staff` as membership roles | PRD §4.3–§4.5 lists the actors Business Owner, Organizer and Staff. `DATA_MODEL.md` line 206 lists the roles `Owner, Manager, Staff`. AUTH-03 (line 44): Owner/Manager/Staff is the "accepted proposed direction, pending final schema approval". | "Provider roles include Business Owner, Organizer, and Staff, subject to the approved domain model." | **1** (role set at product level) + **2** (the open AUTH-03 detail) | Preserved. Two points need confirmation under the existing AUTH-03, not a new item: (a) whether `Manager` stays, since the data model has it and the owner's list does not; (b) how the person role "Organizer" relates to the provider type "Organizer". Both depend on A3 (CF-06). |
| **P0-OD-01** Backend path | `backend/api` | `OPEN_DECISIONS.md` §15 (line 402) approved `backend/functions` for the Firebase backend only | — | **2** (small) | A genuine decision, needed before any backend code exists. Low risk. |
| **P0-OD-02** Retire `backend/functions` | After new CI is green | §15 line 402 | — | **3** | Can wait until `backend/api` CI is green. |
| **P0-OD-04** Outbox vs Redis | "PostgreSQL outbox, no Redis", listed as a gate | Outbox required from the start: line 384 (BMS-R02), line 398, PROV principle 9 (line 69), API-R07 (line 269). Redis is not mentioned anywhere. | "Outbox reliability is required from the beginning." | Outbox: **1**. Redis: **3**. | The outbox **table** must live in PostgreSQL, because it is written in the same transaction as the business change. That is a consequence of the approved atomicity rule, not a choice. Whether a Redis or broker *dispatch* layer is ever added is a deferrable recommendation; BMS-R08 rules out adding it speculatively. Remove it from the Phase 1 gate. |
| **P0-OD-07** Token storage | Gate: HttpOnly refresh cookie + in-memory access token (web) | No approved token-storage decision exists; Firebase previously handled it. Auth methods are approved only for the Management Dashboard (lines 33, 370, 455). | Backend-managed authentication | **2** (principles) + **3** (exact mechanism) | Phase 0 combined two layers. Split:<br>(a) **Before Phase 1:** approve the principles — rotating refresh tokens with reuse detection; no tokens in browser localStorage; mobile refresh token in Keychain/Keystore; access tokens short-lived and treated as hints.<br>(b) **During Phase 1, before the auth contract is frozen:** pick the exact web mechanism (HttpOnly cookie vs alternatives). It depends on the hosting and domain layout (P0-OD-22), which is not decided. Mobile and web storage are separate concerns and should be approved separately. |
| **P0-OD-08** API conventions | Gate: RFC 9457 errors, no envelope, cursor pagination | `API_CONTRACTS.md` line 328: "No common JSON envelope or exact response field names are approved yet. Do not invent one." API-03, API-06 and API-08 are open. | `/api/v1` and OpenAPI | **2** (errors + envelope) + **3** (pagination) | The error format and success-envelope policy are needed for the first contract (auth), so they gate Phase 1 contract work. Pagination is needed only when the first list endpoint arrives (Phase 2/3), so it can wait. |
| **P0-OD-13** Unmerged auth branch | Gate: do not merge; port reusable parts | Branch `e85f0aa`: `FirebaseAuthRepository`, Firebase dependencies in the dashboard `pubspec.yaml`; `auth_repository.dart` line 20 still mentions a "Firebase user"; `ProviderMembership` hard-codes `ProviderType { business, organizer }`. `AuthorizationRepository` says to implement it only after the contract is approved. | Firebase only for FCM | **1** (no Firebase auth) + **2** (branch handling) | Not retaining Firebase auth is already approved. The open choice is procedural: port the non-Firebase files into a new branch and leave the old branch untouched until the owner decides its fate. It is needed before the dashboard auth task (C10), not before Phase 1 starts. Corrections when porting: remove the Firebase wording from the interface comments; keep `ProviderType` provisional until A3 is decided. |
| **Drafts** (`CLAUDE.md`, rules, `DESIGN.md`) | Gate: approve adoption | — | — | **2** (adoption) + **5** (content issues, §3.2) | Approve adoption only after the corrections in §3.2. Several drafts present recommendations as rules. |

## 2. Conflicts between approved decisions and repository documentation

| # | Approved decision (owner) | Outdated or conflicting repository text | Required documentation action |
|---|---|---|---|
| D-01 | NestJS / PostgreSQL / Prisma / REST / OpenAPI; Firebase only for FCM | `BACKEND_ARCHITECTURE.md` (header, §2, §3, §5, §6.4, §7, §13–§15, §19–§21); `DATA_MODEL.md` (header, §2.2, §12–§15); `SECURITY_RULES.md` (whole document targets Firestore/Storage Rules); `API_CONTRACTS.md` §2 (Callable default); `OPEN_DECISIONS.md` §12, §15, AUTH-09, AUTH-10, DATA-R batch; `FINAL_REVIEW_REPORT.md`; PRD §10.7 ("Firestore Security Rules must prevent…") | Supersede the infrastructure statements; keep all domain rules (method is approval A1) |
| D-02 | Dashboards independent, with separate permissions and responsibilities | No contradiction about separation. Lines 372 and 455 define the deployment unit as one app. | Confirm the deployment unit (A2); record the wording either way |
| D-03 | Organization: independent, with members, roles, branches | `DATA_MODEL.md` §4–§6 (Business + Organizer; Branch only under Business) | Record the mapping once A3 is decided |
| D-04 | Rejected, Changes Requested and Withdrawn are distinct | `DATA_MODEL.md` §5.3 status list omits `Withdrawn`; `OPEN_DECISIONS.md` line 68 includes it | Add `Withdrawn` to the data model (CF-04; no approval needed) |
| D-05 | Last Super Admin protection | Listed only as an open item inside AUTH-06 (line 47) | Record as an approved principle; bootstrap and break-glass stay open |
| D-06 | Separation of duties; independent prior approval for sensitive grants | Absent; only "no self-elevation" exists (lines 237, 385) | Record as approved principles; workflow detail open |
| D-07 | Delegation authority ceiling | Recorded for provider memberships only (line 29). Admin delegation is "unresolved" (`SECURITY_RULES.md` line 104). | Record that the ceiling applies to platform-role delegation too |
| D-08 | Explicit authorized reactivation of Disabled accounts | Absent; AUTH-07 leaves enforcement open | Record as an approved principle |
| D-09 | Profile completion and onboarding are separate | Absent (`DATA_MODEL.md` line 177 separates User from provider profiles, which is related but different) | Record |
| D-10 | Initial methods Email + Password and Google; Phone OTP deferred (owner brief, general) | Repository approval is scoped to the **Management Dashboard** only (lines 33, 370, 455). PRD §14 Q1 (line 632) still asks which **customer** methods apply. | Confirm that the same methods apply to Customer Mobile (A6) |
| D-11 | MVP/V1/V2/Future staging; no feature removed | Repository has MVP plus a deferred list (BMS-R04). No V1/V2 labels exist. | Add the staging labels to the roadmap (§3.1, C-08) |
| D-12 | 30-minute capacity reservation | Recorded as "default 30 minutes, configurable within platform limits" (CAP principle 4, line 93; BOOK-02 open) | No conflict. Keep "configurable" explicit so implementations don't hard-code 30 minutes. |
| D-13 | One account, multiple roles with independently scoped permissions | Recorded (AUTH principles 1–3, lines 23–28) | None |
| D-14 | Platform roles, provider membership and account status are separate | Recorded (AUTH principles 1, 3, 7) | None |
| D-15 | Admin approval before eligible providers publish; approval + Owner membership atomic and idempotent with Outbox; review history preserved | Recorded (PRD §10.7; PROV principles 1, 2, 8, 9) | None |
| D-16 | Booking invariants (Pending + hold, instant without hold, held/confirmed consumption, participant attendance) | Recorded (CAP 1–9, BKG-R, ATT-R; `DATA_MODEL.md` §16.1–§16.2) | None (implementation mapping in doc 05 preserves them) |

## 3. Corrections required in the Phase 0 blueprint

These are listed only; they will be applied after owner review.

### 3.1 Numbered documents

| ID | Location | Problem | Correction |
|---|---|---|---|
| C-01 | `16` §1 row CF-01; `16` §3 CF-01; `17` A2 | Asks whether to adopt the stack (already approved) | Reword to "approve the documentation supersession method" |
| C-02 | `06` line 149; `16` §1 CF-03 row | Reinterprets the owner's separation as "areas in one app" | State that the separation is approved; present the deployment unit as an open confirmation with both options, without a reinterpretation |
| C-03 | `16` CF-06 row (line 48) | "Not recommended without new evidence" contradicts the owner's statement | Withdraw; present neutral mapping options |
| C-04 | `16` CF-05; README "Headline findings" item 3; `04` §6 and §5 labels | Labels the safeguards [DIRECTIVE] and implies they need approval | Relabel as approved (owner) and unrecorded in the repository; approval needed only for the doc update |
| C-05 | `16` §5 row "PRD §14 Q1 auth methods — Resolved (approved earlier)" (line 141) | Overstates: the repository approval covers the Management Dashboard only | Change to "Dashboard resolved; customer methods per owner brief, confirmation A6" |
| C-06 | `16` §1 and `17` A7 (P0-OD-04) | Treats an implementation recommendation as a gate | Move to deferrable; note that the outbox table in PostgreSQL follows from the approved atomicity rule |
| C-07 | `16` §1 and `17` A8/A9 (P0-OD-07, P0-OD-08) | Combine gate and deferrable parts | Split as in §1 above |
| C-08 | `11` roadmap | Uses P1–P12/R1 only | Add a stage column: MVP / V1 / V2 / Future (proposed mapping: MVP = R1; V1 = P6 + P8; V2 = P7 + P9 + P10; Future = P11 + P12), for owner confirmation (A7) |
| C-09 | `04` §3 table, `05` §4 and §8, `07` §2, `12` | Assume the Business + Organizer provider model and route `/providers/{providerType}/{providerId}` | Mark provisional pending A3 |
| C-10 | `09` line 20 | "Weather and season never change brightness" is a recommendation; the owner asked how automatic, manual and system modes interact, not for automatic brightness to be excluded | Keep as the recommendation, add an explicit opt-in "automatic" mode as an alternative, and add it to the decision register (new P0-OD-42) |
| C-11 | `05` §4 | Organizer branches implied absent | Depends on A3 |

### 3.2 Drafts

| ID | Draft | Problem | Correction |
|---|---|---|---|
| C-20 | `drafts/CLAUDE.md` line 12 | Describes one "Management Dashboard", omitting the approved Provider / Platform Admin independence | Name both dashboards and their separate permissions; leave the deployment unit to A2 |
| C-21 | `drafts/CLAUDE.md` line 17 and repository map | Lists `app_network`, `fusha_api_client`, `docs/adr`, `contracts/`, `backend/api` as existing | Mark as "planned" until created; `backend/api` depends on P0-OD-01 |
| C-22 | `drafts/CLAUDE.md` non-negotiable rules | Omits account states, the authorization safeguards (D-05..D-09) and the profile vs onboarding distinction | Add one rule covering them, pointing to the source document once recorded |
| C-23 | `drafts/claude-rules/backend.md` | States problem details as a rule; lists "financial" commands as requiring `Idempotency-Key` (approved only for booking commands and check-in; other commands are decided per operation, `API_CONTRACTS.md` §3.2) | Make the error format conditional on A5; reword idempotency to the approved scope |
| C-24 | `drafts/claude-rules/flutter.md` locale line and line 36 | Presents `ar` = Palestinian fallback (P0-OD-11) and the brightness rule (C-10) as rules | Mark both as pending decisions |
| C-25 | `drafts/claude-rules/api-contracts.md` | Route `/providers/{providerType}/{providerId}` assumes the provider model | Mark provisional pending A3 (the file already states the conventions are conditional on P0-OD-08) |
| C-26 | `drafts/DESIGN.md` line 11 | Brand "character" (warm, local, trustworthy, calm) is invented, not approved | Mark as Proposed, to be settled in the plugin's Brief step |
| C-27 | `drafts/DESIGN.md` §1 | Lists audiences as "providers and platform admins on web" without the dashboard separation | Align with C-20 |

No draft contradicts the approved booking, capacity, attendance, Outbox, FCM-only or no-emoji decisions.

## 4. Decisions that genuinely require owner approval

| ID | Decision | Options | Recommendation | Needed by |
|---|---|---|---|---|
| A1 | How to update outdated authoritative documents (D-01, D-04..D-09) | (a) ADRs + "superseded" banners, sections otherwise unchanged; (b) rewrite affected sections in place | (a) — keeps the review history readable; domain sections untouched | Before Phase 1 |
| A2 | Deployment unit for the two independent dashboards | (a) one Flutter Web app (as recorded, line 372) with separate route trees, shells, sessions and permission sets; (b) two Flutter Web apps sharing packages | Owner's choice. The recorded decision is (a). Choose (b) if "independent" was meant to include separate deployment, URLs or release cycles. | Before Phase 1 (affects workspace layout and dashboard auth) |
| A3 | Mapping of "Organization" onto the domain model | (a) "Organization" names the provider entity in general, with Business and Organizer kept as types; (b) a single Organization entity replaces Business and Organizer, with a type attribute; (c) another mapping the owner specifies. Sub-question: can Organizers have branches? | Owner's choice; Phase 0 makes no recommendation (C-03) | Before Phase 2 (identity/providers); does not block Phase 1 foundation |
| A4 | Token-storage principles (P0-OD-07a) | As in §1 | Approve the listed principles | Before Phase 1 |
| A5 | API error format and success-envelope policy (P0-OD-08a) | RFC 9457 + no envelope; custom envelope | RFC 9457 with a stable `code`, no envelope | Before the first contract (start of Phase 1) |
| A6 | Customer Mobile sign-in methods | Same as the dashboard (Email + Password, Google; OTP deferred); different | Same | Before the customer auth slice |
| A7 | Roadmap stage labels mapping (C-08) | As proposed or amended | As proposed | Can be approved with the Phase 0 corrections |
| A8 | Backend workspace path (P0-OD-01) | `backend/api`; `apps/api` | `backend/api` | Before Phase 1 |
| A9 | Handling of the unmerged auth branch (P0-OD-13) | Port to new branch and leave old untouched; merge; delete | Port; old branch untouched until owner decides | Before dashboard auth task C10 |
| A10 | Draft adoption after corrections C-20..C-27 | Adopt; amend; defer | Adopt after corrections | Before Phase 1 |

## 5. Recommendations that can safely be deferred

| Item | Deferred until | Why deferral is safe |
|---|---|---|
| P0-OD-04 Redis or broker for dispatch | A throughput requirement appears | The outbox table is in PostgreSQL regardless; a dispatcher can change later without changing producers |
| P0-OD-07b exact web cookie mechanism | Before the auth contract freeze in Phase 1, with hosting P0-OD-22 | Principles (A4) already constrain it |
| P0-OD-08b pagination format | First list endpoint (Phase 2/3) | The auth slice has no lists |
| P0-OD-02 retire `backend/functions` | New backend CI green | No exported functions; no runtime impact |
| P0-OD-03, 05, 06, 09, 11, 12, 15–19, 22, 24, 27, 28, 40, 41 | During Phase 1, per `17` §D | Tooling or detail choices inside an approved stack |
| Later-phase items P0-OD-10, 14, 20, 21, 23, 25, 26, 29–39 | Their phase (doc 16) | No Phase 1 dependency |
| New P0-OD-42 (C-10) automatic theme mode | Phase 1 theme task (C12) | The neutral skeleton does not depend on it |

## 6. Final list of approvals needed before Phase 1

1. **A1** — documentation update method for the outdated authoritative documents.
2. **A2** — deployment unit for the independent Provider and Platform Admin dashboards.
3. **A4** — token-storage principles (web and mobile).
4. **A5** — API error format and success-envelope policy.
5. **A8** — backend workspace path.
6. **A10** — adoption of the drafts after corrections C-20 to C-27.
7. **Permission to apply corrections C-01 to C-11** to the Phase 0 documents and to record decisions D-04 to D-11 in the authoritative documents. Recording these needs no fresh approval of the decisions themselves; it does need permission to edit authoritative files.

Not needed before Phase 1 starts, but needed during it: **A6** (customer sign-in methods), **A7** (stage labels), **A9** (auth branch handling, before task C10). Needed before Phase 2: **A3** (Organization mapping), together with the existing AUTH-01..AUTH-06, AUTH-11, PROV-01 and PROV-05 items.

---

*Scope note: this review did not modify any existing Phase 0 document, application code, dependency, configuration, schema, Git branch or authoritative document. Nothing was committed or pushed.*
