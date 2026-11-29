# 15 — Migration Risks and Mitigation Plan

**Related:** [03 Firebase](03-firebase-dependency-inventory.md) · [05 Database](05-database-domain-mapping.md) · [16 Open Decisions](16-open-decisions-register.md)

Likelihood (L) and impact (I): H / M / L.

---

| ID | Risk | L | I | Mitigation | Owner stream |
|---|---|---|---|---|---|
| R-01 | **Approved documents and new stack diverge**; sessions follow Firebase-era text (Callable, Firestore Rules, custom claims) | H | H | ADR-0001 superseding infrastructure sections; banner at the top of each affected document pointing to the ADR; `CLAUDE.md` states it | Contracts |
| R-02 | Domain rules lost in translation to PostgreSQL (e.g. claim/lease protocol simplified, backlog guard dropped) | M | H | Mapping table in [05](05-database-domain-mapping.md) §6–§7; concurrency test list carried over verbatim; `P0-OD-20` for any simplification | Backend |
| R-03 | Brief-stated rules not recorded in repo (separation of duties, last Super Admin, delegation, prior approval, reactivation, profile vs onboarding) get implemented inconsistently | H | H | Record them in source documents before P2 (`CF-05`) | Contracts |
| R-04 | Unmerged Firebase auth branch merged by mistake | M | M | Mark branch "do not merge"; port reusable parts in P1 (`P0-OD-13`) | Dashboard |
| R-05 | Backend-managed auth implemented insecurely (token storage on web, refresh reuse, brute force, account linking takeover) | M | H | Rotating refresh tokens with reuse detection; no automatic email-based linking; security review before R1; dedicated auth test suite | Backend |
| R-06 | Web token storage choice (cookie vs memory) blocked by hosting/domain layout | M | M | Decide `P0-OD-07` with hosting (`P0-OD-22`) early in P1 | Backend + Dashboard |
| R-07 | Permission catalogue (AUTH-02) stays open, blocking P2 | H | H | Prioritize AUTH-01..06/11 decisions during P1; mechanism built with test-only catalogue | Owner |
| R-08 | Concurrency bugs under PostgreSQL (lost updates, deadlocks) in capacity and check-in | M | H | Row-lock discipline, CHECK constraints, deterministic lock order (schedule → reservation → booking), retry on serialization/deadlock, concurrency suite in CI | Backend |
| R-09 | Prisma limitations (multi-schema, raw locking, interactive transaction timeouts) | M | M | Verify in P1 spike; fallback single schema; raw SQL repository methods where needed | Backend |
| R-10 | Contract-first slows teams or is bypassed | M | M | Small contract PRs, mock server, CI equality check makes bypass visible | Contracts |
| R-11 | Dialect quality: Saudi copy derived from Palestinian copy (or vice versa) | H | M | Native writers per dialect, CI key independence check, identical-value review list | Product |
| R-12 | Hebrew support incomplete (fonts, plurals, mirroring) | M | M | Font added in P1; Hebrew in verification matrix from P1 | Platform |
| R-13 | Political/market sensitivity of locale and market choices (Hebrew, currencies, place names) | M | H | Owner-approved content policy for place names and market labels (`P0-OD-41`); no hard-coded country lists in clients | Product |
| R-14 | Adaptive theme reduces legibility or surprises users | M | M | Brightness never auto-changed; contrast tests per variant; opt-out | Platform |
| R-15 | Scope pressure from 30 features erodes MVP gates | H | H | Roadmap gates; BMS-R04/R08 rules in `CLAUDE.md` | Owner |
| R-16 | Parallel streams editing shared packages concurrently | M | M | Platform owner sequencing, CODEOWNERS, small PRs first | Platform |
| R-17 | Outbox/worker stalls unnoticed (tickets not issued, notifications delayed) | M | H | Metrics and alerts on outbox lag and dead letters from P1 | Backend |
| R-18 | Storage leaks private documents | L | H | Separate buckets/prefixes, no public ACLs on private, short-lived presigned GET after authorization, tests | Backend |
| R-19 | Two backend workspaces confuse tooling and CI | M | L | Retire `backend/functions` once `backend/api` CI is green (`P0-OD-02`) | Platform |
| R-20 | Existing CI only on `main` lets broken feature merges through | M | M | Extend triggers in P1 | Platform |
| R-21 | Toolchain versions guessed rather than verified | M | M | P1 verification task with recorded evidence (successor of OPS-01) | Backend |
| R-22 | FCM dependency requires Google configuration; privacy obligations for push tokens | L | M | Device tokens stored per user/session, deleted on sign-out; config only in env/secret store | Backend |
| R-23 | Payment provider availability in Palestine limits P11 features (F26, F27) | H | M | Treat as prerequisite research; keep payment ports abstract only when P11 starts (BMS-R08) | Owner |
| R-24 | "Open Experiences by individuals" conflicts with mandatory provider approval | M | M | Decision `P0-OD-39` before P12 | Owner |

## Top five to act on during Phase 1

1. R-01 / R-03: approve ADR-0001 and record the brief's authorization rules in source documents.
2. R-07: schedule AUTH decisions so P2 can start when P1 ends.
3. R-05 / R-06: settle token storage and hosting topology.
4. R-08 / R-09: Prisma + PostgreSQL concurrency spike with the capacity test suite.
5. R-11 / R-12: four-locale infrastructure and reviewer assignments.
