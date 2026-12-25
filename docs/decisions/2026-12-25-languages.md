# Language helpers and NaturalDateInput (umstack 250: items 664–670, 673)

Date: 2026-12-25

## Scope and handoff

This group covers items 664–670 and 673 on branch `feat/250-languages`. Items 671 (Polish and German built-in text sets) and 672 (playground page listing every built-in text in each language with gaps marked) were handed off to the dedicated `feat/250-localization` group by owner scope update.

## Decisions

### Pure, tree-shakeable core helpers with explicit locale arguments

All language helpers live in `@umstack/core` as pure functions with explicit `locale` / `options` arguments and zero global state or language provider, so future localization settings can call them directly and consumers who do not use a helper pay zero bundle cost. Each helper exposes its own subpath export in addition to the root barrel:

- `@umstack/core/search-text` (664, 665): `normalizeApostrophes`, `foldSearchText`, `convertKeyboardLayout`, `alternateSearchText`, `searchMatches`.
- `@umstack/core/ukrainian-sort` (666): `compareUkrainian`, `createUkrainianCollator`, `sortUkrainian`.
- `@umstack/core/plural` (667): `selectPluralForm`, `formatPlural`, `createPluralizer` built on `Intl.PluralRules`.
- `@umstack/core/amount-in-words` (668): `amountInWords` for Ukrainian and English contracts (`UAH`, `USD`, `EUR`).
- `@umstack/core/transliterate` (669): `transliterateUkrainian` implementing Cabinet of Ministers of Ukraine Resolution No. 55 (27 January 2010).
- `@umstack/core/pseudo-locale` (670): `pseudolocalize` and `pseudolocalizeMessages`.
- `@umstack/core/natural-date` (673): `parseNaturalDate` and `formatNaturalDate`.

Tables are plain objects and nothing is computed when the module loads. Maps filled at load time stayed in every bundle that imports `@umstack/core`: MoneyField and Calendar grew by 1.1 kB without using any of this. `pnpm size` shows it.

### Search integration without changing normal-text results (664–666)

`Autocomplete`, `MultiAutocomplete`, `CommandPalette`, `TreeSelect`, `TransferList`, and `PhoneField` already normalize text through `foldSearchText` (which treats `'`, `’`, `ʼ`, and related apostrophes identically). Wrong-keyboard-layout matching (`"ghbdsn"` → `"привіт"`, `"руддщ"` → `"hello"`) runs only when direct search finds nothing, and only for a query with letters and at least three keys that differ between the layouts. Without that limit `.` found every `ю`, and `in` found `штраф`. The price is that one or two letters typed on the wrong layout find nothing until the third.

`Intl.Collator('uk')` already knows the Ukrainian alphabet, so there is no alphabet table of our own. `createUkrainianCollator` adds one thing: apostrophes do not count, while the plain collator puts them before every letter and tells their variants apart. `PhoneField` keeps the plain collator.

### Contract amount in words (668)

Monetary inputs are parsed with exact decimal string / `BigInt` arithmetic up to 999 trillion (`999_999_999_999_999.99`). Values that lose precision—non-finite numbers, unsafe integers, floats at or above `2^45` (where IEEE-754 ULP exceeds 0.01), floating-point drift such as `0.1 + 0.2`, scientific notation, or more than 2 fractional digits—throw `RangeError`. Ukrainian grammar applies feminine gender for hryvnia, kopiyky, and thousands, masculine for dollars, cents, millions, billions, and trillions. An unknown language or currency also throws, because any fallback would put the wrong words into a contract; regional tags such as `uk-UA` are accepted.

For the euro the helper writes `один євро`. Dictionaries disagree on the gender: some give masculine, some neuter (`одне євро`). Only amounts ending in one are affected, except those ending in eleven. The owner has not decided this yet.

### Official Ukrainian transliteration (669)

`transliterateUkrainian` follows KMU Resolution No. 55: word-initial `Є/Ї/Й/Ю/Я` map to `Ye/Yi/Y/Yu/Ya` while medial/final positions map to `ie/i/i/iu/ia`, `зг` maps to `zgh`, and soft sign (`ь`) plus intra-word apostrophes are omitted without resetting word-initial state (`Знам’янка` → `Znamianka`, `Мар’їне` → `Marine`). Stress marks, soft hyphens, and zero-width characters inside a word are dropped in the same way. The tests cover the examples of the official table on [kmu.gov.ua](https://www.kmu.gov.ua/npas/243262567).

### Plural form of the number that is shown (667)

`formatPlural` gives `Intl.PluralRules` the same digit options as `Intl.NumberFormat`. Otherwise `1.4` shown as `1` reads `1 файла`.

### Long-word pseudo-locale in the playground (670)

`playground/src/i18n.ts` adds `'pseudo'` to the topbar language selector (`lang="qps-ploc"`), stretching all playground UI strings with accented characters and boundary brackets (`⟪…⟫`) while preserving `{placeholder}` tokens. Bilingual demo fixtures read `getContentLocale()` so `Intl` formatters continue receiving valid BCP 47 locales while the shell stresses layout containment.

### NaturalDateInput component (673)

`NaturalDateInput` is a dedicated native `<input type="text">` component across core and all seven adapters (`web`, `react`, `remix`, `vue`, `svelte`, `solid`, `angular`), keeping the segmented `DateInput` unchanged and free of natural-language parser bytes. Typing a phrase shows an interpretation preview (`formatted` + `ISO` + constraint status) without mutating the committed value until the user presses `Enter` or clicks `Accept`. The preview is announced through a separate status region that is always present: a region added together with its text is often not read, and one that holds the button repeats it. `Escape` reverts any unaccepted draft; bounds (`min`, `max`, `unavailableDates`) block acceptance with an explanation.

The parser refuses instead of guessing: dates that do not exist, two-digit years, and results outside the years 1–9998. It reads back every date it formats in Ukrainian, English, Polish, and German, so an accepted date can be edited in place. The weekday in front of a date is not compared with it, because editing the day leaves the old weekday there; the preview shows the real one.

## Verification limits

- Vitest unit tests, shared cross-adapter contract suites, SSR tests, typechecks, package builds, Oxlint, Knip, component-guide generation checks, and direction checks ran locally.
- Playwright (`e2e/natural-date-input.spec.ts`) and visual regression scenes (`playground/visual/scenes/natural-date-input.tsx`) were authored but not executed, per owner instructions awaiting browser-run permission.
