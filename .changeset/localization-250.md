---
"@umstack/core": minor
"@umstack/web": minor
"@umstack/react": minor
"@umstack/vue": minor
"@umstack/svelte": minor
"@umstack/solid": minor
"@umstack/angular": minor
"@umstack/remix": minor
---

Add full library localization across `@umstack/core` and all seven adapters (`I18nProvider` / `provideI18n` / `provideUmI18n` / `<um-locale>`), cached locale formatters (`useLocale`, `useDateFormatter`, `useNumberFormatter`, `useListFormatter`, `useRelativeTimeFormatter`, `useCollator`, `useFilter`), built-in tree-shakeable language packs (`@umstack/core/locales/en`, `/uk`, `/pl`, `/de`), locale-aware number/date input handling, and RTL propagation into portaled and top-layer overlays.

Every built-in text of the components follows the provider, including the schedule, diagram, table, chart, code, media, and date field components. A text prop still wins, and without a provider or a language pack the texts stay English. `NaturalDateInput` reads dates, weekdays, and words such as "tomorrow" in the language of the page, and `RepeatRule` writes its sentence in it. Components that worked in React Server Components still do, with English built-in texts there.
