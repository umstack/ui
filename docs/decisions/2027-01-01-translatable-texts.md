# Make the texts of every component translatable

Date: 2027-01-01

## Decision

The owner asked to make the last fixed English texts translatable with the existing [localization](2026-12-25-localization.md), in core and all seven adapters, without a change for current users. 466 texts in 93 files were known, and a stricter check found more. The agent chose the details below, not the owner.

- **Numbers and dates follow the page only inside a provider.** These components formatted with `en-US` or the browser's language before. `pageLocale()` keeps that on a page without a provider.
- **Labels that are templates, such as `'{count} selected'`, stay plain strings**, because applications already pass them. Other languages use wording that fits every number ("Обрано: 3"). Labels that are functions use plural forms.
- **A shown error is stored as a question to the labels, not as text**, so a new language changes it. An announcement that was already spoken is not repeated.
- **Exported English defaults stay**, such as `defaultCookieCategories` and `defaultAnnotatorColors`. `cookieCategories(i18n)` and `createPasswordRules({ i18n })` give the translated ones.
- **The list of files that wait for translation is gone.** `pnpm check:localization` has no backlog any more. It also looks for English in tables that no key reads, and for adapters that do not pass `i18n`.
- **All documented examples are also rendered in Ukrainian**, in every adapter, and once more with the language changed while they are open. Reading source code cannot find a text that an adapter forgets to refresh.

Still English: the spoken text of formulas, and emoji names outside English and Ukrainian. Both have a prop that replaces them. Errors for developers stay English on purpose.

The Polish, German, French, Spanish, and Arabic texts were written by the agent and not checked by native speakers.
