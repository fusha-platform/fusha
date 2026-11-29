# 10 — Flutter Design System and UI Skills Integration Plan

**Related:** [06 Flutter](06-flutter-integration-blueprint.md) · [08 Localization](08-localization-rtl-architecture.md) · [09 Theme](09-adaptive-theme-architecture.md) · [14 Claude Code](14-claude-code-instructions-plan.md) · [`/DESIGN.md`](../../DESIGN.md) (activated 2026-11-29)

**[DIRECTIVE]** `flutter-modern-ui` (installed, v1.8.0) is the mandatory methodology for future Flutter UI work: Study → Brief → Ask → Plan → Build → Verify → Record. Extend the existing design system; reuse tokens and shared widgets; preserve state management, routing, DI and architecture; support four locales, RTL/LTR, light/dark, adaptive themes and accessibility; verify rendered screens across sizes, text scales, locales and themes; review screenshots and fix problems; maintain a version-controlled `DESIGN.md`; **no emoji anywhere in the UI**. The existing design system is not replaced without documented evidence and explicit approval.

Phase 0 scope: audit and integration plan only. No screen is redesigned.

---

## 1. Plugin capabilities relevant to Fusha [FACT]

| Plugin element | Use in Fusha |
|---|---|
| Skill `flutter-design-system` (mode **A. Extend**) | Extend tokens/components; produce and maintain `DESIGN.md` |
| Skill `flutter-motion` | Motion level decision (none/soft/expressive) recorded in `DESIGN.md`; reuse `AppMotion*` tokens |
| Skill `flutter-ui-verify` | Render matrix: phone/tablet/desktop × text scale 1.0/1.3/1.6 × light/dark × touch/desktop × LTR/RTL; overflow and system-bar checks; contrast test; screenshots reviewed |
| Agent `flutter-ui-reviewer` | Independent screenshot review against `DESIGN.md` before UI work is reported done |

The plugin expects `DESIGN.md` at the project root; none exists. A draft is provided at [`/DESIGN.md`](../../DESIGN.md) (activated 2026-11-29) for approval and promotion in Phase 1.

## 2. Existing design system audit [FACT]

### 2.1 Inventory

| Layer | Contents |
|---|---|
| Colors | Brand `navy #123B62`, `teal #12B8A6`, `orange #FF9B54`; light/dark backgrounds, surfaces, text; semantic success/error/warning/info |
| Color scheme | `AppColorScheme.light` (primary navy, secondary teal), `dark` (primary teal, secondary orange); only core roles set (container/outline/tertiary roles left to defaults) |
| Theme extension | `AppColorsExtension` (background, surface, elevatedSurface, primary/secondary text, disabled, border, divider, semantic) with `lerp` |
| Spacing | 4-pt scale `xxs 4` … `section 80` |
| Radius | `xs 4` … `xxl 24`, `full` |
| Shadows | `AppShadows` |
| Typography | `AppTextStyles.build(fontFamily)` (display/headline/title/body/label), weights 400–700; families IBM Plex Sans Arabic and Inter |
| Motion | Durations `fast 150`, `normal 200`, `medium 250`, `stagger 40`; curves |
| Responsive | Breakpoints 600/900/1200/1440; `context.isMobile/isTablet/isDesktop/isWideDesktop` |
| Components | Badges (badge, status, notification), bottom sheets (base, header, action, selection), buttons (button, icon button; types and sizes), cards (card, header, footer, info, action), chips (chip, choice, filter, input), dialogs (base, alert, confirm, actions), loading (circular, linear, overlay, shimmer, skeleton), navigation (bottom nav, navigation bar, rail, tab bar, breadcrumb, item), text fields (text, password, search; types and states) |
| Tests | 11 component test files |
| Public API | Single barrel `design_system.dart` |

### 2.2 Strengths

- Token-driven, theme-extension-based, no hard-coded user text in components.
- Covers the primitives both apps need (navigation rail for web, bottom bar for mobile, sheets, dialogs, skeletons).
- `AppBreadcrumb` already handles RTL chevrons.
- Tests exist per component family.

### 2.3 Findings to address (Phase 1, through the plugin's Extend/Repair workflow)

| ID | Finding | Impact | Recommended action |
|---|---|---|---|
| DS-01 | No `DESIGN.md` | Plugin workflow has no contract | Promote [`/DESIGN.md`](../../DESIGN.md) (activated 2026-11-29) after approval |
| DS-02 | README is the Flutter template placeholder | Onboarding friction | Replace with usage doc |
| DS-03 | No Hebrew font; `AppTypography` maps by `languageCode == 'ar'` only | Hebrew renders in fallback system font | Add IBM Plex Sans Hebrew; map by script; add `fontFamilyFallback` ([08](08-localization-rtl-architecture.md) §7) |
| DS-04 | `AppNotificationBadge` uses `Positioned(right: …)` | Badge on wrong side in RTL | `PositionedDirectional(end: …)` |
| DS-05 | `AppActionCard` uses `Icons.arrow_forward_ios_rounded` unconditionally | Arrow points the wrong way in RTL | Directional icon selection |
| DS-06 | `warning` equals brand `orange` | Warning and brand accent indistinguishable; dark-mode secondary is the same orange | Distinct warning token; contrast check |
| DS-07 | Several colors defined inline in `AppColorsExtension` (e.g. `0xFF64748B`) rather than in `AppColors` | Token drift | Centralize as named tokens |
| DS-08 | `ColorScheme` sets only core roles | Material 3 components (containers, outline, surfaceContainer*) fall back to derived defaults that may not match brand | Define full role set for light and dark |
| DS-09 | `AppThemeMode` enum unused; no ambient extension | Theme preference not wired | Implement per [09](09-adaptive-theme-architecture.md) |
| DS-10 | No golden/visual tests | Visual regressions undetected | Adopt `flutter-ui-verify` matrix in CI where feasible |
| DS-11 | `labelSmall` and `labelMedium` both 12 pt; `titleMedium` 14 pt | Hierarchy may be flat; check against plugin's density guidance | Review in the Brief step, not changed unilaterally |
| DS-12 | No empty/error state components | Every feature would invent its own | Add to `shared_widgets` ([06](06-flutter-integration-blueprint.md) §8) |
| DS-13 | Components accept optional raw `Color` overrides (e.g. bottom navigation) | Escape hatch for off-system colors | Document as discouraged; review usage in PRs |

None of these justify replacing the design system. All are extensions or repairs.

## 3. Integration workflow per UI task

```mermaid
flowchart LR
  S[Study: read DESIGN.md, design_system API, the feature's existing screens] --> B[Brief: purpose, audience, states, locales]
  B --> A[Ask: only genuinely open questions]
  A --> P[Plan: components reused, tokens, new components justified]
  P --> BU[Build: tokens only, directional APIs, ARB strings, no emoji]
  BU --> V[Verify: flutter-ui-verify matrix + contrast + RTL]
  V --> R[Review: flutter-ui-reviewer on screenshots, fix findings]
  R --> REC[Record: update DESIGN.md decisions and component inventory]
```

Rules:

1. **Study first.** Read `DESIGN.md` and the `design_system` barrel before touching UI.
2. **Reuse before create.** A new design-system component requires a stated reason (no existing component fits) and is added to `DESIGN.md`.
3. **Where things go:** primitives and tokens → `design_system`; cross-feature composed widgets → `shared_widgets`; feature widgets (`ActivityCard`, `BookingCard`) → the feature (existing README rules [FACT]).
4. **Architecture is preserved:** the plugin must not introduce a different state-management, routing or DI approach.
5. **No emoji** in strings, ARB files, icons, illustrations, notifications or test fixtures that render UI. Enforced by a CI grep for emoji code-point ranges in `lib/**` and `*.arb`.
6. **Done means verified:** screenshots across the matrix are reviewed and issues fixed before reporting UI work complete.

## 4. Verification matrix (Fusha profile)

| Dimension | Values |
|---|---|
| Device | Phone (small and large), tablet, desktop web (dashboard: 1280 and 1440 widths) |
| Text scale | 1.0, 1.3, 1.6 |
| Brightness | Light, dark |
| Ambient | Neutral, one seasonal, one weather variant (once [09](09-adaptive-theme-architecture.md) lands) |
| Direction / locale | `en` (LTR), `ar-PS` (RTL), `ar-SA` (RTL, string length variance), `he` (RTL) |
| Input | Touch (mobile), pointer + keyboard (dashboard) |

To keep runs practical, the full cross product is used for design-system components; feature screens use a reduced pairwise set defined in `DESIGN.md`.

## 5. Phase 1 design-system work (proposed, not started)

1. Promote `DESIGN.md` (after approval).
2. Fix DS-03, DS-04, DS-05 (correctness issues).
3. Add Hebrew font and script-based typography.
4. Complete `ColorScheme` roles; distinct warning token (with owner sign-off on colors — DS-06/DS-08 change visible appearance).
5. Add `AmbientPalette` extension skeleton with the neutral variant only.
6. Add shared state views in `shared_widgets`.
7. Add emoji and directional-API CI checks.
