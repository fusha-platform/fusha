# 11 — Complete 30-Feature Product Roadmap

**Related:** [04 Backend](04-target-backend-architecture.md) · [12 Parallel Development](12-parallel-development-plan.md) · [16 Open Decisions](16-open-decisions-register.md) · [17 Readiness](17-phase-1-readiness-checklist.md)

**[DIRECTIVE]** All 30 features are part of the approved vision; none is removed. Principle: *Extensible by Design, Not Overengineered by Default.*
**[APPROVED]** MVP scope and order: BMS-R01 (complete commercial journey), BMS-R02 (P0 modules), BMS-R04 (deferred: community feed/posts/comments/messaging, advanced reviews, full complaints, coupons/promotions, advanced analytics, offline ticket verification, payment gateway, automated payouts, subscription billing, recommendation engine), BMS-R05 (Foundation → Identity & Providers → Catalog & Publishing (+ minimum Discovery in parallel) → Scheduling & Bookings → Tickets & Attendance → Discovery/Dashboard read models → Notifications & Operations).

Phases and releases below are **[REC]**. Phase numbers are delivery phases, not the backend document's historical "Phase 1–7" list (which they supersede only after approval).

---

## 1. Phase overview

```mermaid
flowchart LR
  P0[P0 Blueprint] --> P1[P1 Platform Foundation and Migration]
  P1 --> P2[P2 Identity and Providers]
  P2 --> P3[P3 Catalog, Publishing, Discovery minimum]
  P3 --> P4[P4 Scheduling and Bookings]
  P4 --> P5[P5 Tickets, Attendance, Notifications]
  P5 --> R1{{R1 MVP launch - Palestine}}
  R1 --> P6[P6 Discovery and Planning]
  R1 --> P8[P8 Provider Growth]
  P6 --> P7[P7 Community and Trust]
  P6 --> P9[P9 Advanced Booking]
  P8 --> P9
  P7 --> P10[P10 Intelligence]
  P6 --> P10
  P9 --> P11[P11 Payments and Monetization]
  P11 --> P12[P12 Strategic Expansion and Ecosystem]
  P7 --> P12
```

P6 and P8 can run in parallel after R1. P10 can start its data foundations (interaction events) in P6.

### 1.1 Stage mapping — proposal (A7, not approved)

| Stage | Phases | Notes |
|---|---|---|
| **MVP** | P1–P5 → R1 | BMS-R01 commercial journey |
| **V1** | P6 Discovery & Planning, P8 Provider Growth | First post-launch expansion |
| **V2** | P7 Community & Trust, P9 Advanced Booking, P10 Intelligence | — |
| **Future** | P11 Payments & Monetization, P12 Strategic Expansion | Depends on online payments and partner policy |

Every one of the 30 features keeps a stage; none is removed or downgraded. The mapping must be reconciled with the approved product roadmap before it is treated as approved.

## 2. Phase definitions and release criteria

| Phase | Scope | Gate to start | Release / exit criteria |
|---|---|---|---|
| **P1** Platform Foundation & Migration | NestJS skeleton (`api` + `worker`), Docker env, Prisma baseline (platform tables only: outbox, idempotency, audit skeleton if approved), OpenAPI pipeline + mock, auth core (email/password, Google, sessions, refresh rotation) **only if AUTH gate items needed for auth are approved**, Flutter `app_network`, `fusha_api_client`, dashboard auth on API, 4-locale ARB infrastructure, theme preference wiring, design-system repairs DS-03..05, CI for all streams, `CLAUDE.md` and rules | [17](17-phase-1-readiness-checklist.md) satisfied | All CI green; a user can sign up, sign in (email/Google), refresh, sign out on the dashboard against local Docker; contract and mock published; no Firebase auth/Firestore/Storage code remains on any branch intended for merge |
| **P2** Identity & Providers | Platform roles, account states, MFA for Admin/Super Admin, provider applications, review history, atomic approval + Owner membership, memberships, branches, context switching | AUTH-01..AUTH-06, AUTH-11, PROV-01, PROV-05 (or scoped down), CF-05 recorded | Negative-authorization and ID-substitution tests pass; last-Super-Admin and separation-of-duties tests pass; audit rows for every sensitive action |
| **P3** Catalog, Publishing, Discovery minimum | Activities, versions, categories, translations, media upload, activity review, publish/suspend, public read model, guest list/search/detail | PROV-02, PROV-03, PROV-04, PROV-06, DATA-05 (transformed), P0-OD-10 | Unpublished/private data never appears in public endpoints (tests); published version stable while revision reviewed |
| **P4** Scheduling & Bookings | Schedules, capacity, Request/Instant booking, approval/rejection/cancellation/expiration, idempotency | CAP-01..CAP-03, CAP-06 (for attendance window), CAP-08, BOOK-01, BOOK-05, BOOK-06, BOOK-08, OPS-07 | Concurrency suite passes (overbooking, double release, approval-vs-expiration); expired holds never confirmable |
| **P5** Tickets, Attendance, Notifications | Ticket issuance via outbox, QR verification, individual/group check-in, finalization, ticket expiry, FCM push, transactional email | ATT-01..ATT-07, DATA-10, P0-OD-14 | Check-in/finalization race tests pass; outbox lag and dead-letter metrics visible; push delivered in the user's locale |
| **R1 MVP** | BMS-R01 journey end to end, Customer Mobile + Dashboard, 4 locales, light/dark | P1–P5 exit criteria, OPS-04/05, DATA-06/08 (launch-level), API-07/09/10 | Launch checklist (security review, load test, backup restore test, store review) |
| **P6** Discovery & Planning | F1 (full), F3, F4, F6, F7 | R1 | Feature-level criteria below |
| **P7** Community & Trust | F11, F12, F13, F14 | P6 (F6 for F13); moderation policy `P0-OD-33` | Moderation queue and reporting live before UGC is public |
| **P8** Provider Growth | F21, F24, F25, F23, F22 | R1; pricing model CAP-08 for F22/F23 | Provider data isolation tests extended to analytics/CRM |
| **P9** Advanced Booking | F9, F10, F8, F28 | P4 domain stable; P8 F25 for institutional staff roles | Capacity invariants unchanged; new flows reuse booking core |
| **P10** Intelligence | F2, F5, F17, F18, F19, F20, F16 | Interaction event pipeline (from P6), privacy/consent policy `P0-OD-34`, AI provider decision `P0-OD-35` | Recommendations explainable and grounded in real platform data; opt-out respected |
| **P11** Payments & Monetization | Online payment gateway (BOOK-04), refunds, settlement; F26, F27 | Payment provider for target markets `P0-OD-36`; financial entity model (BKG-R05/R06 detail) | Reconciliation tests; financial records append-only with corrective entries |
| **P12** Strategic Expansion | F15, F29, F30 | P7, P11 (rewards with monetary value), partner policy | Partner API keys/scopes, rate limits, audit |

## 3. Feature catalogue

Legend — **MVP**: included in R1 at the stated level; deps = feature or platform dependencies.

### Domain 1 — Discovery & Experiences

| # | Feature | Phase | Depends on | Prerequisite decisions | Release criteria |
|---|---|---|---|---|---|
| 1 | Hybrid discovery (lists, visual feed, maps) | **MVP: list + category + detail** (P3); feed + map in P6 | Public read model; F3 for map mode | Media pipeline (DATA-05) | Smooth list/feed/map switching preserving filters; RTL-correct carousels |
| 2 | Personalized recommendation feed | P10 | Interaction events (P6), F1 feed | Consent & data use `P0-OD-34` | Cold-start fallback; measurable lift vs non-personalized |
| 3 | Interactive map, nearby, distance, list/map switch | P6 | Geodata on activities/schedules, location permission UX | Maps SDK `P0-OD-23`; PostGIS `P0-OD-21` | Accurate distance; works without location permission (city choice) |
| 4 | Context-based discovery (family, children, dates, friends, budget, occasions) | P6 | Curated taxonomy/tags on activities (catalog), price model | Taxonomy ownership (admin-managed) | Filters localized in 4 locales; providers can tag within moderation |
| 5 | Natural-language intelligent search | P10 (basic keyword search in MVP P3) | Search infra (PostgreSQL FTS with Arabic/Hebrew normalization → semantic search) | AI provider `P0-OD-35` | Dialect-tolerant queries in Palestinian/Saudi Arabic and Hebrew |

### Domain 2 — Booking & User Experience

| # | Feature | Phase | Depends on | Prerequisite decisions | Release criteria |
|---|---|---|---|---|---|
| 6 | Advanced wishlist with collections | P6 (simple favorites may enter MVP if OPS-06 approves) | Identity, catalog | OPS-06 | Collections private by default |
| 7 | Activity comparison | P6 | Normalized comparable attributes (price model, duration, location) | CAP-08 | Comparison of 2–4 items, mobile-first layout |
| 8 | Multi-activity trip planning and itinerary booking | P9 | Booking core, F6, schedule availability; itinerary = orchestrated individual bookings, each with its own capacity transaction | Itinerary atomicity policy (all-or-nothing vs best effort) `P0-OD-37` | No capacity invariant weakened; partial failure clearly reported |
| 9 | Group bookings and participant confirmations | P9 | BookingParticipant model (MVP), notifications | Participant change policy (BKG-R07 detail) | Participant confirmations never alter capacity outside approved operations |
| 10 | Intelligent waitlists | P9 | Capacity release events, notifications, hold mechanism | Waitlist offer hold duration and fairness policy `P0-OD-38` | Offers respect holds; no overbooking |

### Domain 3 — Community

| # | Feature | Phase | Depends on | Prerequisite decisions | Release criteria |
|---|---|---|---|---|---|
| 11 | UGC posts, photos, videos, verified reviews | P7 | Attendance (verified = attended booking), media pipeline incl. video, moderation | Review rules (PRD Q12), moderation `P0-OD-33` | Verified badge only from attendance evidence; report/takedown flow |
| 12 | Public/private profiles and following | P7 | Identity profile | Privacy defaults | Private by default unless decided otherwise |
| 13 | Shareable public collections | P7 | F6 | Link-sharing privacy | Share links revocable |
| 14 | Activity Q&A | P7 | Moderation, provider notifications | Who may answer (provider, community) | Provider answers labeled |
| 15 | Gamification, achievements, rewards | P12 | F11, attendance, coupons (F23) for rewards | Reward economics | Anti-abuse rules; no rewards for fake activity |

### Domain 4 — Intelligence & Differentiation

| # | Feature | Phase | Depends on | Prerequisite decisions | Release criteria |
|---|---|---|---|---|---|
| 16 | AI Experience Assistant grounded on platform data | P10 (last in phase) | F5, public read API, availability queries; assistant may suggest but never books without explicit user confirmation through the normal booking API | AI provider, safety and grounding policy `P0-OD-35` | Answers cite real activities; no hallucinated availability/prices |
| 17 | Surprise Me | P10 | F2 or rules-based selection over F4 context | — | Respects budget/context filters |
| 18 | Smart Budget Planner | P10 | Price model, F8 | CAP-08, BOOK-05 | Totals computed server-side in minor units |
| 19 | Weather/time/season-aware recommendations | P10 | Ambient context service (built for themes, [09](09-adaptive-theme-architecture.md)), indoor/outdoor attributes | Weather provider `P0-OD-30` | Fallback when weather unavailable |
| 20 | Image-based discovery | P10 | Media embeddings or vision API | AI provider `P0-OD-35` | Privacy: uploaded query images not retained beyond policy |

### Domain 5 — Provider Platform

| # | Feature | Phase | Depends on | Prerequisite decisions | Release criteria |
|---|---|---|---|---|---|
| 21 | Advanced provider analytics | P8 (basic operational counts in MVP dashboard) | Read models, event history | PRD Q15 (MVP reports) | Strict provider scoping |
| 22 | Dynamic pricing | P8 (late) | Price model, booking price snapshots | CAP-08, fairness/consumer-protection policy | Price snapshot at booking is immutable |
| 23 | Coupons and promotions | P8 | Price model; redemption ledger | Funding (provider vs platform), BOOK-05 | Redemption idempotent and audited |
| 24 | Provider CRM | P8 | Customer data access policy within provider scope | Privacy policy (DATA-09) | Only customers with a relationship to that provider |
| 25 | Staff, operations, branches, advanced permissions | Basic memberships/branches in **MVP (P2)**; advanced in P8 | AUTH-02 catalogue | Delegation rules (CF-05) | Delegation ceiling and separation of duties enforced |

### Domain 6 — Strategic Expansion

| # | Feature | Phase | Depends on | Prerequisite decisions | Release criteria |
|---|---|---|---|---|---|
| 26 | Gift experiences | P11 | Online payments, voucher entity | BOOK-04, `P0-OD-36` | Voucher redemption exactly once |
| 27 | Customer subscriptions and memberships | P11 | Recurring billing | BOOK-04, subscription model | Entitlements server-side |
| 28 | Corporate, school, institutional group bookings | P9 | F9, invoicing (P11 for online settlement), institution accounts | Institutional entity model; must stay a booking marketplace feature, not an LMS [APPROVED PRD §3.1] | Bulk participants handled via durable operations |
| 29 | Open Experiences by individuals/communities | P12 | Provider onboarding variant | **Conflict check:** every provider requires platform approval [APPROVED]; individuals would need an approved provider type or a reviewed listing flow `P0-OD-39` | Safety review before public listing |
| 30 | Ecosystem: partner APIs, affiliate/referral, integrations, additional apps, white-label | P12 | Stable `/api/v1` public subset, API keys/OAuth clients, webhooks with signatures | Partner terms, multi-tenant branding | Partner scopes, rate limits, signed webhooks, audit |

## 4. Cross-cutting prerequisites created early (to avoid rework)

These are built **only when their first consumer arrives**, but their shape is anticipated now to stay extensible without overengineering:

| Capability | First consumer | Anticipated by |
|---|---|---|
| Outbox events with stable identities | P4 bookings / P2 approvals | F10 waitlists, F2 interaction signals, F30 webhooks |
| Translation tables | P3 categories/activities | All content features |
| Media pipeline (images) | P3 | F11 video (extend), F20 |
| Ambient context service | Theme ([09](09-adaptive-theme-architecture.md)) | F19 |
| Interaction event log (views, saves) | P6 | F2, F17, F21 |
| Market/country configuration (currency, locale defaults, time zone) | P1 config, P4 pricing | Multi-market expansion |
