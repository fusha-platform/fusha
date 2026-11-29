# 09 — Adaptive Theme Architecture

**Related:** [06 Flutter](06-flutter-integration-blueprint.md) · [08 Localization](08-localization-rtl-architecture.md) · [10 Design System](10-design-system-ui-skills-plan.md) · [11 Roadmap](11-product-roadmap.md) (feature 19)

**[DIRECTIVE]** Light, dark, adaptive behavior influenced by weather, seasonal visual adaptation. User preferences respected; manual selection supported; weather/season never unexpectedly override explicit choices; selection logic separated from widgets; caching and fallback defined. Not implemented in Phase 0.

**[FACT]** `AppTheme.light/dark(locale)` exist; `AppThemeMode { light, dark, system }` exists but is unused; apps hard-code `ThemeMode.system`.

---

## 1. Two independent axes [REC]

The key design decision is to separate **brightness** from **ambience**:

| Axis | Controls | Values | Who decides |
|---|---|---|---|
| **Brightness mode** | Light vs dark color scheme (contrast-critical) | `system`, `light`, `dark` | User (default `system`) |
| **Ambient styling** | Accent tint, illustrations, hero imagery, subtle surface tint, seasonal motifs | `off`, `seasonal`, `seasonal + weather` | User (default per `P0-OD-28`) |

**Recommendation (not an approved rule, P0-OD-42):** weather and season do not change brightness; they only adjust ambient tokens within the brightness the user chose. Alternative: an explicit opt-in "automatic" mode in which conditions may also select brightness — acceptable as long as it is never the silent default and an explicit choice always wins. This guarantees "no unexpected override": a user who picked Dark stays in Dark during a sunny summer day; they may see warmer accents if ambient styling is on.

An optional "Auto (adaptive)" brightness mode that follows local sunset/sunrise is **not** recommended for MVP; if wanted, it becomes a fourth explicit brightness value the user must select (`P0-OD-29`).

## 2. Resolution model

```mermaid
flowchart TD
  P[User preferences: brightnessMode, ambientMode] --> R[ThemeResolver - pure Dart]
  S[System: platform brightness, high contrast, reduce motion] --> R
  C[Context provider: season, weather, cached] --> R
  R --> O[ResolvedTheme: ThemeMode + AmbientPalette + motionLevel]
  O --> A[AppTheme.light/dark with AmbientPalette extension]
  A --> M[MaterialApp.router]
```

Precedence (highest first):

1. **Accessibility system settings**: high contrast → ambient tint disabled, contrast-safe palette; reduce motion → ambient animations disabled.
2. **Explicit brightness choice** (`light`/`dark`) → fixed. `system` → platform brightness.
3. **Ambient mode** = `off` → neutral palette.
4. **Weather signal** (if ambient includes weather and data is fresh) → weather variant.
5. **Season** (from date + market hemisphere) → seasonal variant.
6. **Fallback** → neutral palette.

`ThemeResolver.resolve(preferences, systemSignals, context) -> ResolvedTheme` is a pure function, fully unit-tested, with no Flutter widget dependencies.

## 3. Components and ownership [REC]

| Component | Package | Responsibility |
|---|---|---|
| `AmbientPalette` (ThemeExtension) | `design_system` | Token set for accents/tints/imagery keys; variants for neutral, 4 seasons, weather conditions (clear, cloudy, rain, heat, cold); each variant defined for light and dark |
| `AppTheme.light/dark(locale, ambient)` | `design_system` | Builds `ThemeData`; ambient is an input, not computed inside |
| `ThemeResolver`, `ThemePreferences`, `AmbientContext` | `shared_services` (pure Dart) | Selection logic |
| `ThemePreferenceCubit` | each app (`core/theme`) | Loads/saves preferences, listens to system signals and context provider, emits `ResolvedTheme` |
| `AmbientContextRepository` | each app `data` layer | Fetches/caches season and weather |
| Weather data | Backend endpoint `GET /api/v1/context/ambient?lat=&lng=` or market/city based [REC] | Proxies a weather provider (`P0-OD-30`), caches per area, returns coarse condition only; the same service later powers feature 19 recommendations |

Widgets never compute season or weather; they read `Theme.of(context).extension<AmbientPalette>()`.

## 4. Season and weather rules

| Signal | Source | Freshness | Fallback |
|---|---|---|---|
| Season | Device date + market hemisphere (all initial markets northern hemisphere); optional locally defined seasonal events (Ramadan, Eid, summer) as a curated calendar from the backend (`P0-OD-31`) | Daily | Neutral |
| Weather | Backend ambient endpoint, coarse location (city level) only with user consent; or market default city without location permission | Cache 1–3 h (configurable) | Season → neutral |
| No network | Last cached value if fresh, else season | — | — |

Privacy: no precise location is required for theming; coarse city or explicit city choice is enough.

## 5. Transitions and stability

- Ambient changes apply on app resume or at most once per session window (no mid-interaction recoloring).
- Transition with `AnimatedTheme` using `AppMotionDurations.medium`; disabled under reduce motion.
- Hysteresis: weather variant must persist across two consecutive fetches before switching (prevents flicker on borderline data).

## 6. Accessibility and quality gates

- Every ambient variant in both brightness modes passes WCAG AA contrast for text and essential UI (automated contrast test in the `flutter-ui-verify` matrix).
- Status colors (`success`, `error`, `warning`, `info`) are **never** ambient-tinted.
- Ambient never changes layout, typography or component shapes.
- No emoji in ambient imagery or copy [DIRECTIVE]; seasonal motifs are vector illustrations owned by the design system.

## 7. Preferences storage

- Local: `shared_preferences` (non-sensitive).
- Signed-in sync: optional profile fields `themePreference`, `ambientPreference` (contract in a later slice) so the dashboard and mobile can share them — `P0-OD-32`.

## 8. Testing

| Test | Scope |
|---|---|
| Unit | `ThemeResolver` precedence table (all combinations), season calculation, cache expiry, hysteresis |
| Widget | `AmbientPalette` present in both themes; status colors unchanged |
| Visual | `flutter-ui-verify` matrix includes neutral + at least one seasonal + one weather variant per brightness |
