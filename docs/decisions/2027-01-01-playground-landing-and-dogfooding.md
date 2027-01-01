# Landing page built from umstack components

Date: 2027-01-01

## Decision

- The home page of the playground sells the library: one promise, a live form, the same component in seven frameworks, the download size with its limits, and then the catalog.
- The landing page uses `@umstack/web` for its form, main buttons, copy button and GitHub link. One `um-locale` around the page gives them the language of the site.
- The form does not use the validation messages of the browser. They follow the language of the browser, not of the page, and they cannot be styled. `um-form validation-behavior="aria"` turns them off, and the fields show translated texts.
- Date and time are two fields. `um-date-picker` orders and separates the parts of a date by locale. The time is an `um-select` with times formatted for the locale, because `<input type="time">` follows the browser language.
- The top bar, search, sidebar and docs pages use native elements directly: `<dialog>`, `popover`, `<details>`, radio groups and `<select>`.

## Found by using our own components

These are worked around in the playground and not changed in the library:

- `.btn` sets no `font-family` and no `text-decoration`. Without the optional preflight, buttons use the browser font and `um-button href` is underlined. The `base` layer in `playground/index.html` covers both.
- At size `sm`, a date picker is 38px high and a select is 32px high.
- `core/src/css/a11y.css` draws a focus ring on the input and on its wrapper, so a text field shows two rings.
- The library has no time field.

## Limits

`playground/tests/home-landing.test.mjs` checks the form in English, Ukrainian and German, the sizes against `docs/comparison.md`, and compiles the seven snippets. Layout was checked by eye in Chromium only. The Polish, German, French, Spanish and Arabic texts were not checked by native speakers.
