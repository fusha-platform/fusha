# 08 — Localization and RTL Architecture

**Related:** [06 Flutter](06-flutter-integration-blueprint.md) · [07 API](07-api-contract-strategy.md) · [09 Theme](09-adaptive-theme-architecture.md) · [10 Design System](10-design-system-ui-skills-plan.md)

**[DIRECTIVE]** Four distinct locales: Palestinian Arabic, Saudi Arabic, English, Hebrew. Natural dialect for each Arabic variant; they are **not interchangeable**. Arabic and Hebrew are RTL; English is LTR. Locale-aware dates, numbers, currencies, pluralization. No hard-coded user-facing strings.

**[FACT]** Today: `ar` and `en` ARB files, 3 keys per app, generic Arabic copy (e.g. "اكتشف تجارب جديدة" is MSA-leaning, not Palestinian). Default locale hard-coded to `ar`. No Hebrew font. `AppTypography` picks the font by `languageCode == 'ar'`.

---

## 1. Locale identifiers [REC]

| Locale | Flutter `Locale` | BCP 47 tag (API) | Direction | Primary currency (display) |
|---|---|---|---|---|
| Palestinian Arabic | `Locale('ar', 'PS')` | `ar-PS` | RTL | ILS (others per market, `BOOK-05`) |
| Saudi Arabic | `Locale('ar', 'SA')` | `ar-SA` | RTL | SAR |
| English | `Locale('en')` | `en` | LTR | per market |
| Hebrew | `Locale('he')` | `he` | RTL | ILS |

Currency is driven by the **activity's market/price**, not by the UI locale; locale only controls formatting. A Saudi-Arabic reader viewing a Palestinian activity sees ILS formatted in `ar-SA` conventions.

## 2. Flutter ARB structure [REC]

`gen-l10n` requires a language-only fallback file for any region-specific file. To prevent silent dialect mixing:

```text
lib/l10n/
├── app_en.arb        template (English, with @descriptions and placeholders)
├── app_ar.arb        Palestinian Arabic (base Arabic fallback = launch market)
├── app_ar_SA.arb     Saudi Arabic — must contain every key
└── app_he.arb        Hebrew
```

- `app_ar.arb` carries `"@@locale": "ar"` and the Palestinian copy; `ar-PS` resolves to it.
- **CI completeness check:** every key in `app_en.arb` must exist in **all three** other files, and `app_ar_SA.arb` must define every key itself (no inheritance from `app_ar.arb`). A missing Saudi key fails CI rather than showing Palestinian text.
- A second check flags `app_ar_SA` values identical to `app_ar` values for review (identical is allowed when genuinely the same, but must be acknowledged in an allowlist).
- Every key has an `@key.description` with context for translators (screen, tone, max length).
- ICU plurals and selects for counts and gender: Arabic needs zero/one/two/few/many/other forms; Hebrew one/two/other (and `many` in some CLDR versions). Never concatenate translated fragments.
- Which Arabic content a user with another Arabic region (`ar-EG`, `ar-JO`) receives is `P0-OD-11` (recommendation: Palestinian fallback; offer an explicit choice in settings).

### 2.1 Shared vs app strings

- Each app owns its ARB files (current pattern).
- `design_system` components take all text as parameters (verified: no hard-coded literals in components) — keep it that way; accessibility labels too.
- Shared state views in `shared_widgets` receive text from the caller.
- Error code → message keys live in each app (`errorInsufficientCapacity`, …) generated from the error-code registry ([07](07-api-contract-strategy.md) §4.2), with a CI check that every registered code has a key.

### 2.2 Translation workflow

- English is the template for structure, **not** the source for tone: Palestinian and Saudi copy are written natively by dialect-fluent writers, not translated word by word from English or from each other.
- Review roles per locale (owner decision `P0-OD-24`).
- Glossary of product terms per locale (فُسحة brand name, "experience", "booking", "provider") stored in `docs/localization/glossary.md` in Phase 1.

## 3. Locale selection and persistence [REC]

```mermaid
flowchart TD
  A[App start] --> B{User preference stored?}
  B -- yes --> C[Use stored locale]
  B -- no --> D{Device locale supported?}
  D -- exact match --> C2[Use it]
  D -- other Arabic region --> E[Fallback per P0-OD-11]
  D -- no --> F[Market default: ar-PS]
  C --> G[MaterialApp.locale]
  C2 --> G
  E --> G
  F --> G
  G --> H[Accept-Language on every API call]
  G --> I[Sync to profile when signed in]
```

`LocalePreferenceCubit` lives in `shared_services` (pure resolution logic) and is wired in each app. Changing locale rebuilds `MaterialApp` and refetches locale-dependent content.

## 4. RTL review checklist

| Area | Rule |
|---|---|
| Layout | Use `EdgeInsetsDirectional`, `AlignmentDirectional`, `PositionedDirectional`, `start/end` everywhere; ban `left/right` in UI code via a custom lint or grep CI check |
| Icons | Directional icons (back, forward, chevrons, arrows, send, reply) mirror in RTL — use icons that auto-mirror or `Directionality`-aware selection; non-directional icons (search, clock, checkmark) never mirror; media playback icons do not mirror |
| Known defects | `AppNotificationBadge` uses `Positioned(right:)`; `AppActionCard` uses `Icons.arrow_forward_ios_rounded` unconditionally — fix in Phase 1 ([10](10-design-system-ui-skills-plan.md) §2.3) |
| Navigation | `go_router` page transitions slide from the start edge; back gestures follow platform conventions (iOS swipe from the leading edge in RTL is handled by Flutter) |
| Animations | Horizontal motion (carousels, shared-axis transitions, progress) uses directional offsets; page indicators fill in reading direction |
| Lists and carousels | Horizontal `ListView` order follows `Directionality`; snapping and "see all" placement at the end edge |
| Mixed content | Phone numbers, booking references, prices and Latin brand names inside RTL text are wrapped with bidi isolation (`⁨…⁩` or `Text` with explicit `textDirection`) to prevent reordering |
| Text input | `TextField` direction follows content for user-entered text; numeric fields LTR |
| Maps | Map controls placed by start/end; map labels come from the provider |
| Charts (dashboard) | Time axes run right-to-left in RTL **only** if approved by design review (`P0-OD-25`); default keep time axes LTR as is common for Arabic/Hebrew dashboards |

Verification: the `flutter-ui-verify` matrix includes LTR and RTL for every UI change ([10](10-design-system-ui-skills-plan.md) §4).

## 5. Formatting

| Concern | Approach |
|---|---|
| Dates/times | `intl` `DateFormat` with the active locale; schedule times displayed in the **schedule's IANA time zone** with the zone shown when it differs from the device zone |
| Calendar | Gregorian for all locales initially; Hijri display for Saudi Arabic is `P0-OD-26` |
| Digits | Western Arabic digits (0–9) vs Eastern Arabic-Indic digits per Arabic locale is `P0-OD-27` (recommendation: Western digits for both Arabic locales for prices and references, matching common usage in Palestine and widespread use in Saudi apps; confirm with dialect reviewers) |
| Numbers | `NumberFormat.decimalPattern(locale)` |
| Currency | `NumberFormat.currency(locale, name: currencyCode)` from minor units; never floating point for arithmetic |
| Relative time | Localized ARB plural strings, not English libraries |
| Names/addresses | Free-form; no first/last ordering assumptions |
| Sorting | Locale-aware collation for client-side lists; server-side search uses PostgreSQL collations |

## 6. Backend localization [REC]

| Content type | Strategy |
|---|---|
| Error messages | Clients localize from stable `code`. Problem `detail` is optionally localized by the backend for safe display/fallback |
| Platform-managed content (categories, policy text) | Translation tables with required locales `ar-PS`, `ar-SA`, `en`, `he` (CI/admin validation for completeness) |
| Provider-authored content (activity title/description) | Source locale required; additional locales optional per `P0-OD-10`; API returns the best match for `Accept-Language` plus `contentLocale` so the UI can set text direction correctly |
| Push notifications and emails | Rendered server-side in the user's stored preferred locale using server-side message catalogues (ICU MessageFormat) with the same four locales |
| Booking snapshots | Store the localized texts that were displayed when the booking was made [APPROVED snapshot immutability] |
| Search | Locale-aware text search configuration per language (Arabic normalization of hamza/ta marbuta/alef variants; Hebrew niqqud stripping) — design in the discovery phase |

## 7. Typography for four locales [REC]

| Script | Font | Status |
|---|---|---|
| Arabic | IBM Plex Sans Arabic | Present |
| Latin | Inter | Present |
| Hebrew | IBM Plex Sans Hebrew (same superfamily as the Arabic face) | **Missing** — add in Phase 1 (license check: SIL OFL) |

`AppTypography.build(locale)` should map by **script** (`ar` → Arabic face, `he` → Hebrew face, else Latin face) and set `fontFamilyFallback` so mixed-script strings (Latin brand names inside Arabic, Arabic names inside English) render with the right glyphs. Line height must be checked for Arabic diacritics at text scale 1.6.

## 8. Accessibility

- Semantic labels localized; screen readers read RTL correctly when `Directionality` is right.
- Text scale up to at least 1.6 verified without clipping ([10](10-design-system-ui-skills-plan.md) §4).
- Avoid conveying meaning by color alone (status badges have text).
