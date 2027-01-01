# Localization

One setting around the application gives every component its language: built-in texts, dates, numbers, sorting, the first day of the week, and the reading direction. Every adapter has it on the main export and on the `/i18n` subpath.

| Adapter | Provider | Read the language |
| --- | --- | --- |
| React, Remix, Solid | `I18nProvider` | `useI18n`, `useLocale` |
| Vue | `I18nProvider` or `provideI18n()` | `useI18n`, `useLocale` |
| Svelte | `I18nProvider` | `useI18n`, `useLocale` |
| Angular | `provideUmI18n()` for the application, `<um-i18n-provider>` for a part of a page | `injectI18n`, `injectLocale` |
| Web Components | `<um-locale>` | `getElementI18n(element)` |

See the [generated guide](locale/AGENTS.md) for one example per framework.

## Set the language

```tsx
import { I18nProvider } from '@umstack/react'
import { uk } from '@umstack/core/locales/uk'

<I18nProvider locale="uk" locales={[uk]}>
  <App />
</I18nProvider>
```

`locale` chooses the language and the formats. `locales` holds the language packs. English, Ukrainian, Polish, and German are ready at `@umstack/core/locales/en`, `/uk`, `/pl`, and `/de`. A language without a pack still gets its own dates, numbers, order, and direction, with English texts.

Providers can be nested: a part of the page may use another language. The provider renders an element with `lang` and `dir` that does not affect the layout. Turn it off with `wrapper={false}` around `<html>`, and set `lang` and `dir` on `<html>` yourself. Angular and Web Components always have their own element.

Without a provider, a component follows the nearest `lang` attribute on the page, and then the language of the browser. On a server and in the first render it is English.

### Web Components

```html
<um-locale lang="uk" id="app-locale">
  <um-pagination total="8" page="2"></um-pagination>
</um-locale>

<script type="module">
  import '@umstack/web'
  import { uk } from '@umstack/core/locales/uk'

  document.getElementById('app-locale').locales = [uk]
</script>
```

`locales` and `messages` are properties. The elements inside may start before or after `um-locale`.

## Change the language

Keep the language in your own state and pass it to the provider. Components change their texts in place: typed text, selection, focus, and open windows stay. Load the pack first, so that the page never shows English in between:

```ts
const packs = {
  uk: () => import('@umstack/core/locales/uk').then(module => module.uk),
  pl: () => import('@umstack/core/locales/pl').then(module => module.pl),
}

const pack = await packs[locale]()
setLanguage({ locale, locales: [pack] })
document.documentElement.lang = locale
```

A message that is on the page, such as a validation error, changes too. A screen reader does not repeat an announcement that it has already read.

The library does not save the choice. Save it in your application.

## Add a language

```ts
import { defineLocale, definePartialLocale } from '@umstack/core/i18n'

// Some texts. The others stay English.
export const it = definePartialLocale('it', {
  'pagination.next': 'Pagina successiva',
  'autocomplete.results': { one: '{count} risultato.', other: '{count} risultati.' },
})

// All texts. TypeScript reports every missing one.
export const fr = defineLocale('fr', { /* … */ })
```

- Copy the English pack to start. `MessageKey` is the type of every key, and the localization page of the documentation site lists all texts.
- Keep placeholders such as `{count}` as they are.
- Give a text with a count every plural form that `Intl.PluralRules` names for the language: `one`, `few`, `many`, and `other` in Ukrainian and Polish, and six forms in Arabic.
- Arabic, Hebrew, Persian, and Urdu read right to left without another setting. `direction` changes it.
- `locale="fr-CA"` uses the `fr` pack with Canadian dates and numbers.

## Replace a text

The first text that exists is shown:

1. the text prop of the component, such as `label` or `labels`;
2. `messages` on the provider;
3. the language pack;
4. English.

```tsx
<I18nProvider locale="uk" locales={[uk]} messages={{ 'dialog.close': 'Закрити вікно' }}>
```

Text that you create outside a component takes the language as an option: `createPasswordRules({ minLength: 12, i18n })`, `cookieCategories(i18n)`.

`messages` belong to one language. A nested provider with another language does not take them.

## Numbers, dates, and plurals

`useDateFormatter`, `useNumberFormatter`, `useListFormatter`, and `useRelativeTimeFormatter` (`inject…` in Angular) give the `Intl` formatter for the language of the provider. Each one is created once for a language and its options. Outside components use `getDateFormatter(locale, options)` and the other `get…` functions from `@umstack/core/i18n`.

`parseLocalizedNumber(text, locale)` reads what `formatLocalizedNumber` writes, including spaces, apostrophes, and Arabic digits. `formatPlural(count, forms, { locale })` chooses a plural form.

Fields submit the same machine value in every language: an ISO date, a decimal string, a phone number with `+`.

## Search and sort

`useCollator` sorts by the alphabet of the language: Ґ comes after Г in Ukrainian. `useFilter` has `contains`, `startsWith`, and `endsWith`, which ignore case and accents, so `cafe` finds `Café`. `toLowerCase()` and `includes()` do neither.

## Right to left

Layout, arrow keys, menus, and windows turn with the direction of the provider. In your own styles use logical properties such as `margin-inline-start`. Keep code, formulas, and phone numbers in an element with `dir="ltr"`.

## Server rendering

Pass the same `locale` and `locales` on the server and in the browser. Nothing is stored between requests, so requests in different languages do not affect each other. Do not read `navigator.language` while rendering: the server does not have it, and the markup would differ.

In React Server Components, components without the client directive cannot read the provider. Their built-in texts are English there; pass the text props, or render them in a client component. See [Next.js](../frameworks/nextjs.md).

The published Solid package and Web Components render in the browser only.

## Bundle size

Components carry only their English texts. A language pack is in the bundle only when the application imports it, and a dynamic `import()` moves it to its own file.

## Limits

- Polish and German were not checked by a native speaker.
- The spoken text of [FormulaViewer](code-and-text.md) and the messages about mistakes in a formula are English. Set `label` in other languages.
- The built-in emoji names of `EmojiPicker` are English and Ukrainian. Pass `names` in other languages.
- `amountInWords` writes amounts in Ukrainian and English only.
- Native messages, such as “Please fill out this field”, come from the browser in the browser's language.

## Contributor notes

`pnpm check:localization` finds English that is written into a component, missing texts, and missing plural forms. It also fails when an adapter uses a part of core that takes `i18n` and does not pass it. Exceptions with their reasons are in `scripts/localization-exceptions.json`.

The tests of every adapter render all documented examples on a Ukrainian page and compare them with a page that becomes Ukrainian while it is open. See [translated examples](../../packages/core/test-support/AGENTS.md#translated-examples).
