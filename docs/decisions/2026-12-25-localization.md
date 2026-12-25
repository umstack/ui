# Localization Architecture for umstack

**Date:** 2026-12-25
**Branch:** `feat/250-localization`
**Items:** Library localization + Item 671 (Polish and German text sets) + Item 672 (Built-in text catalog page with gaps marked) + Playground multi-language UI & app-supplied locale packs

## Context

Previously, every umstack component defined its own English defaults (such as `CarouselLabels` / `carouselLabels()`, inline `aria-label="Close"`, or English validation messages) and selected components accepted an isolated `locale?: string` prop. There was no shared app-level language or direction setting, no built-in non-English catalogs, no cached locale formatters across adapters, and no automated guard against new hard-coded English strings or missing translations.

## Design Decisions & React Aria Comparison

We reviewed React Aria's public internationalization architecture (`I18nProvider`, `useLocale`, `useCollator`, `useFilter`, `useDateFormatter`, `useNumberFormatter`, `useLocalizedStringFormatter`, `LocalizedStringProvider`, `@react-aria/optimize-locales-plugin`, and `@internationalized/date` / `number` / `string`).

### Ideas adopted

1. **Framework-native scoped providers (`I18nProvider` / `provideI18n` / `provideUmI18n` / `<um-locale>`):**
   - Each adapter exposes a scoped provider in its own idiom: React context (`I18nProvider`), Vue provide/inject (`I18nProvider` & `provideI18n`), Svelte 5 context (`I18nProvider.svelte`), Solid context (`I18nProvider`), Angular DI (`provideUmI18n` & `UmI18nProvider`), Remix `@remix-run/component` context (`I18nProvider`), and Web Components (`<um-locale>`).
   - Providers support nesting, live runtime updates, and zero mutable module globals so concurrent SSR requests in different languages never leak state.
   - Without a provider, SSR renders `'en'` / `'ltr'` and clients resolve nearest `[lang]` -> `<html lang>` -> `navigator.language` after hydration (`useSyncExternalStore` server snapshot in React; post-mount observers in Vue/Svelte/Solid/Angular/Remix), avoiding hydration mismatches.
2. **Cached Intl formatters & search filter across all adapters:**
   - Bounded caches in `@umstack/core/i18n` back `useLocale`, `useDateFormatter`, `useNumberFormatter`, `useListFormatter`, `useRelativeTimeFormatter`, `useCollator`, and `useFilter` (`startsWith`, `endsWith`, `contains` using `Intl.Collator({ usage: 'search', sensitivity: 'base' })`, supporting multi-character equivalences like German `ü`/`ue` and `ß`/`ss`).
   - Ukrainian collation and plural rule selection reuse the shared helpers merged from `feat/250-languages` (`compareUkrainian` and `pluralForm` / `formatPlural`).
3. **Locale-aware number parsing & date segment order:**
   - `parseLocalizedNumber`, `isValidPartialNumber`, and `formatLocalizedNumber` parse locale decimal separators (comma or dot), grouping separators (spaces, NBSP, dots, commas, apostrophes), and non-ASCII digits including Arabic-Indic (`٠-٩`), Extended Arabic-Indic (`۰-۹`), and Arabic decimal/group marks (`٫`, `٬`).
   - `DateFieldState` / `CalendarState` / `DatePicker` derive segment order, first day of the week (`getFirstDayOfWeek`), month/weekday names, and RTL segment navigation from the resolved locale.
4. **RTL mirroring including portaled / top-layer overlays:**
   - Every provider reflects `lang` and `dir` on a `display: contents` wrapper (`wrapper={false}` supported when wrapping `<html>`), and every overlay/popover/dialog/tooltip/menu/toast element explicitly binds `dir={i18n.hasProvider ? i18n.direction : undefined}` so overlays moved to `document.body` or promoted to the top layer keep RTL layout and mirrored arrow keys.
5. **Typed message catalog & clear resolution priority:**
   - `LocalizedMessages` in `packages/core/src/i18n/keys.ts` enumerates every built-in UI text key; `defineLocale()` enforces completeness at compile time (`SlavicLocalizedMessages` requires `one`, `few`, `many`, `other` for Ukrainian and Polish).
   - Priority: **component text prop -> app `messages` on provider -> loaded/built-in locale pack -> English fallback**.
   - Nested providers inherit parent `locales` dictionaries, while flat `messages` overrides inherit only when staying on the same locale (preventing overrides in one language from leaking into a nested subtree in another language).

### Ideas intentionally left out (and why)

1. **Bundler locale-stripping plugin (`@react-aria/optimize-locales-plugin`):**
   - Left out. Instead of bundling all locales into core and requiring consumers to configure a Webpack/Vite/Rollup/esbuild plugin to strip unused ones, umstack ships each built-in language pack at its own subpath export (`@umstack/core/locales/en`, `/uk`, `/pl`, `/de`). Components pass their own inline English fallback literal to `i18n.t(key, fallback, params)` and never import any locale pack. Apps import only the languages they ship, achieving zero-config bundler-agnostic tree-shaking verified by `pnpm size`.
2. **Global SSR string-injection script (`LocalizedStringProvider` writing to `window[Symbol.for(...)]`):**
   - Left out. Because dictionaries are normal ES modules passed via `locales={[uk]}` on the framework provider, SSR and client hydration share the exact same import with zero script-tag injection or window globals.
3. **`@internationalized/number` / `@internationalized/string` runtime dependencies:**
   - Left out to avoid adding runtime dependencies. Native `Intl.NumberFormat.formatToParts`, `Intl.PluralRules`, `Intl.Collator`, `Intl.ListFormat`, `Intl.RelativeTimeFormat`, and `Intl.Locale.getWeekInfo` (with CLDR fallback table) cover all required functionality in our supported Node/browser matrix, while `@internationalized/date` continues to be used for calendar math.
4. **Bundling French, Spanish, and Arabic inside `@umstack/core`:**
   - Left out of `@umstack/core` by owner decision: the library ships English, Ukrainian, Polish, and German (`en`, `uk`, `pl`, `de`). French, Spanish, and Arabic component packs live in `playground/src/locales/` and are registered through the public `defineLocale()` + provider `locales` API, proving the app-extensibility contract end-to-end.

## Connect a New Component to Localization (Second-Pass Checklist)

Because 26 parallel branches add new components concurrently, new components merged later are connected in a second pass using this short checklist (also added to `.claude/skills/add-component/SKILL.md`):

1. Add all built-in UI strings (labels, announcements, validation errors, plurals) as typed keys in `packages/core/src/i18n/keys.ts` (`LocalizedMessages`).
2. Add translations to `packages/core/src/locales/{en,uk,pl,de}.ts` (with `one`/`few`/`many`/`other` plural forms for `uk` and `pl`) and to `playground/src/locales/{fr,es,ar}.ts`.
3. Accept optional `i18n?: I18nContextValue` (and `locale?: string` when formatting/sorting/searching) on core state/controller options, resolving defaults with `i18n.t(key, fallback, params)` so component props keep priority.
4. In all seven adapters (`web`, `react`, `vue`, `svelte`, `solid`, `angular`, `remix`), read the active context (`getElementI18n` + `observeElementI18n` / `useI18n` / `injectI18n`) and pass `i18n` and `locale: props.locale ?? i18n.locale` into core helpers and inline defaults.
5. On overlays/popups/dialogs/menus/tooltips/portals, set `dir={i18n.hasProvider ? i18n.direction : undefined}` so moved/top-layer overlays mirror in RTL.
6. Run `pnpm check:localization` and `pnpm check:direction` and add a focused localization assertion to the adapter tests.

## Decisions after the Merges

- **Later components.** The components that came with the merges are connected as well: media viewers, diagrams and tables, code and text, schedules, date fields, layout, and typography. Their default `labels` are built with `labelTable()`, once per language context.
- **Without a provider** components follow the nearest `lang` attribute, `<html lang>`, and then the browser. Charts and tables used `en-US` before; they now follow the same order.
- **`check:localization` reads the source.** It compares each English fallback with the English pack, finds texts that nothing uses, and scans core as well as the adapters. Exceptions live in one file, `scripts/localization-exceptions.json`, each with its reason. An exception that is not needed any more is an error.
- **Natural dates** take the names of months, weekdays, and "tomorrow" from `Intl` for languages without their own phrase list, so the field can read every date that it shows. Phrases such as "in 3 days" need a list.
- **React Server Components.** The provider needs context, which does not exist there. The build points components to `#i18n`, and the `react-server` condition of the package gives them a version without hooks that returns English. The alternative was `'use client'` on every component, which would have taken Spinner, Chip, or Kbd out of server components.
- **Order of registration in Web Components.** Markup is usually on the page before the script. `um-locale` is registered first, and `observeElementI18n` waits for it when an application registers elements in its own order.
- **The playground** takes the language from `?lang=`, then the saved choice, then the browser. A choice goes to storage and to the address; a detected language goes to neither. Each language is its own file, and a language that does not load leaves the page as it is.
- **Not translated by design:** the spoken text and the error messages of formulas, and `amountInWords`, which exists in Ukrainian and English only.

## Translation Review Status & Verification Limits

- **Ukrainian (`uk`)**: Authored for natural Ukrainian phrasing without russisms or literal calques.
- **Polish (`pl`), German (`de`), French (`fr`), Spanish (`es`), Arabic (`ar`)**: **Not checked by a native speaker.**
- **Page texts of the playground** (getting started, theme builder, developer tools, chooser, migration, changelog, examples of applications, comparison, guides, and this localization page) exist in English and Ukrainian. The other languages show the English text, marked with `lang="en"`, and a note.
- **Playground component catalog descriptions**: `catalog-uk.ts` covers Ukrainian; `pl`, `de`, `fr`, `es`, `ar` currently display English descriptions marked with `lang="en"` and an interface note, with a per-language catalog loader ready for the second-pass translation.
- **Browser / visual verification**: Playwright (`e2e/localization.spec.ts`) and visual regression (`playground/visual/scenes/localization.tsx`) files are added but were not executed locally in this pass (per repository/owner instructions).
