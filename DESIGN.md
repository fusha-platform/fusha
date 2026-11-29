# Fusha — Design Contract

Read this file before any Flutter UI work. It describes the system that exists in `packages/design_system` and the rules for extending it. Do not create a competing system. Items marked **Proposed** are not approved and must be settled through the `flutter-modern-ui` Brief step, with owner sign-off where they change appearance.

## 1. Product context

- Product: Fusha (فُسحة). Tagline (PRD): "Discover. Book. Experience." / "كل يوم إله فُسحة."
- Applications:
  - **Customer Mobile**: guests and customers discover and book.
  - **Management Dashboard** (web): delivers two **independent** dashboards, the **Provider Dashboard** (business owners, organizers, staff) and the **Platform Admin Dashboard** (admins, super admins). Each has its own navigation, shell, permissions and workflows. They are never combined into one dashboard (ADR-0002).
- Brand character and voice: **Proposed, not defined.** Settle this in the Brief step before the first redesign.
- No emoji anywhere in the UI.

## 2. Tokens (existing)

| Group | Tokens |
|---|---|
| Brand colors | navy `#123B62`, teal `#12B8A6`, orange `#FF9B54` |
| Light | background `#F5F7FA`, surface `#FFFFFF`, text `#182433` |
| Dark | background `#101923`, surface `#192633`, elevated `#223342`, text `#F5F7FA` |
| Semantic | success `#16A36A`, error `#DC4545`, warning `#FF9B54` (same value as brand orange; a distinct warning token is **Proposed**), info `#1657D6` |
| Color roles | Light: primary navy, secondary teal. Dark: primary teal, secondary orange |
| Extension | `context.appColors`: background, surface, elevatedSurface, primaryText, secondaryText, disabled, border, divider, success, error, warning, info |
| Spacing | 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80 (`AppSpacing.xxs` … `section`) |
| Radius | 4, 8, 12, 16, 20, 24, full (`AppRadius`) |
| Type | Arabic: IBM Plex Sans Arabic. Latin: Inter. Weights 400/500/600/700. Scale: display 36/30, headline 24/20, title 16/14, body 16/14/12, label 14/12/12. A Hebrew face (IBM Plex Sans Hebrew) is **Proposed** for when Hebrew is added |
| Motion | fast 150 ms, normal 200 ms, medium 250 ms, stagger 40 ms. Motion level: **Proposed** (decide in the `flutter-motion` step) |
| Breakpoints | mobile < 600, tablet < 900, desktop < 1440, wide ≥ 1440 |

Use tokens only. No raw `Color(0x…)`, magic spacing or ad-hoc text styles in feature code.

## 3. Components (existing)

- Badges: badge, status, notification.
- Bottom sheets: base, header, action, selection.
- Buttons: button (with types and sizes), icon button.
- Cards: card, header, footer, info, action.
- Chips: chip, choice, filter, input.
- Dialogs: base, alert, confirm, actions.
- Loading: circular, linear, overlay, shimmer, skeleton.
- Navigation: bottom bar, navigation bar, rail, tab bar, breadcrumb, item.
- Text fields: text, password, search.

**Proposed** additions in `shared_widgets`: empty-state view and error-state view.

Placement: primitives in `design_system`, cross-feature composites in `shared_widgets`, feature widgets in their feature.

Known defects to fix:
- `AppNotificationBadge` uses `Positioned(right:)`, so it is wrong in RTL.
- `AppActionCard` always shows a forward arrow and does not mirror.

## 4. Themes

- Light, dark and system modes exist. The selected mode is a user preference.
- Adaptive weather and season behavior is **Proposed** (`docs/phase-0/09-adaptive-theme-architecture.md`). Rule regardless of design: conditions never override an explicit user choice (P0-OD-42).

## 5. Locales and direction

- Supported today: Arabic (`ar`, RTL) and English (`en`, LTR).
- Target locales: Palestinian Arabic, Saudi Arabic and Hebrew. Each is added only with its own authored translations, and one dialect is never derived from another.
- Use directional APIs only, and mirror directional icons.

## 6. Verification profile

- Components: phone, tablet and desktop × text scale 1.0/1.3/1.6 × light/dark × LTR/RTL.
- Feature screens: a pairwise subset that covers every supported locale, both brightness modes, and text scale 1.6 at least once.
- Contrast must meet WCAG AA.
- The `flutter-ui-reviewer` agent reviews screenshots before work is reported done.

## 7. Decision log

| Date | Decision | Status |
|---|---|---|
| 2026-11-29 | Design contract activated from the audit (Phase 0, corrections C-26/C-27 applied) | Active |
