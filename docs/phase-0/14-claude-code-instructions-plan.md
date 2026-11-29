# 14 — Claude Code Instructions Plan

**Related:** [10 Design System](10-design-system-ui-skills-plan.md) · [12 Parallel Development](12-parallel-development-plan.md) · activated files: [`/CLAUDE.md`](../../CLAUDE.md), [`/.claude/rules/`](../../.claude/rules/)

**[FACT]** No `CLAUDE.md` and no `.claude/` directory exist in the repository. The `flutter-modern-ui` plugin is installed at user level.

---

## 1. Goals

1. Every session starts with the decisions that must not be broken, without reading 7,000 lines of design documents.
2. Instructions are short, layered and path-scoped so a backend session does not load Flutter rules and vice versa.
3. Instructions point to authoritative documents rather than duplicating them (no second source of truth).
4. The `flutter-modern-ui` workflow and the no-emoji UI rule are mandatory for Flutter UI work.

## 2. Recommended structure

| File | Loaded | Size target | Content |
|---|---|---|---|
| `/CLAUDE.md` | Always | ≤ 120 lines | Product identity, stack, repo map, non-negotiable rules, Phase gates, where decisions live, how to work (plan first, small PRs, no commit without request) |
| `/.claude/rules/architecture.md` | Always (no `paths`) | ≤ 80 lines | Module ownership, layer rules, server-authoritative domains, decision labels, conflict handling |
| `/.claude/rules/backend.md` | `paths: backend/api/**` | ≤ 120 lines | NestJS layout, transactions, outbox, idempotency, auth/permissions, Prisma rules, logging/redaction |
| `/.claude/rules/flutter.md` | `paths: apps/**, packages/**` | ≤ 120 lines | Clean Architecture, BLoC/Cubit, go_router, get_it, networking, l10n (4 locales), RTL, theme, **flutter-modern-ui workflow**, **no emoji** |
| `/.claude/rules/api-contracts.md` | `paths: contracts/**, backend/api/src/**/presentation/**` | ≤ 80 lines | Contract-first flow, conventions, error codes, versioning |
| `/.claude/rules/testing.md` | Always | ≤ 80 lines | Test pyramid, required concurrency/negative-auth tests, UI verification, "done means verified" |

Path-scoped rule loading via `paths` frontmatter should be verified against the Claude Code version in use at Phase 1; if unavailable, the same files are referenced from `CLAUDE.md` by stream.

Activated 2026-11-29 after corrections C-20..C-27: [`/CLAUDE.md`](../../CLAUDE.md) and [`/.claude/rules/`](../../.claude/rules/).

## 3. Skills, agents and settings

| Item | Recommendation |
|---|---|
| `flutter-modern-ui` skills and `flutter-ui-reviewer` | Use as is; referenced from `flutter.md` |
| Project skill `fusha-contract-slice` | **Recommended later** (after two slices) — a checklist skill that walks a slice through C1→C3 ([12](12-parallel-development-plan.md) §3). Not created now to avoid premature tooling |
| Project agent `fusha-domain-guardian` | **Optional** — a read-only reviewer agent that checks a diff against CAP/BKG/ATT/AUTH invariants. Worth adding once booking code exists (P4) |
| `.claude/settings.json` | Recommend a shared allowlist for read-only commands (`git status/log/diff`, `melos analyze/test`, `npm test`), and deny rules for `git push --force`, `prisma migrate reset` against non-local URLs, and `docker compose down -v`. Personal settings stay in `settings.local.json` (already git-ignored pattern recommended) |
| Hooks | Optional post-edit hook running the emoji/directional-API check on changed Dart/ARB files (lightweight, fast) |

## 4. Content principles for the instruction files

- State rules as imperatives with the reason in one clause.
- Link to the authoritative document and section for detail.
- Never restate a rule differently from its source; if a rule changes, change the source document and the instruction in the same PR.
- Mark open items explicitly ("do not implement until AUTH-02 is decided").
- Keep the files free of secrets, personal data and environment URLs.

## 5. Adoption

1. Owner approved the drafts on 2026-11-29 (A10); corrections C-20..C-27 applied; files activated.
2. Phase 1 platform PR copies them to their target paths.
3. After the first two slices, review what sessions still get wrong and amend the rules (short feedback loop rather than longer files).
