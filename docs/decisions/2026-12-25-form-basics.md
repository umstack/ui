# Form-basics components (items 501-503, 509-515, 532, 534)

Date: 2026-12-25

## Decision

Implement all 12 components in the `form-basics` group as standalone subpath exports in `@umstack/core` and all seven adapters (`web`, `react`, `remix`, `vue`, `svelte`, `solid`, `angular`), sharing one framework-independent state/view/DOM-sync controller architecture in `@umstack/core` (following `MoneyField` and `PhoneField`):

| Item | Component | Core module & CSS | Key contract choices |
| --- | --- | --- | --- |
| 501 | `TagInput` | `tag-input.ts`, `tag-input.css` | Splits pasted lists on commas, semicolons, tabs, newlines; refuses duplicates/invalid/over-limit values with messages that name each skipped value; keyboard Backspace/Delete/Arrow removal; submits repeated `FormData` entries via managed hidden inputs. |
| 502 | `RepeatableRows` | `repeatable-rows.ts`, `repeatable-rows.css` | Schema-driven field rows or the application's own row content, with stable internal keys, add/copy/remove/reorder, min/max bounds, focus management, polite announcements, and indexed names (`group[0].field`). |
| 503 | `CascadingSelect` | `cascading-select.ts`, `cascading-select.css` | Native `<select>` levels supporting static nested trees or async `loadOptions`/`loadLevel` with per-level `AbortController` + generation counter so stale late answers/errors are always ignored, plus inline retry. A stored child that its parent no longer offers is cleared with a message. |
| 509 | `PasswordField` | `password-field.ts`, `password-field.css` | Native password input with show/hide toggle (its name changes between "Show" and "Hide", so it has no `aria-pressed`), `purpose` (`current-password` / `new-password`), paste always allowed, and factual verifiable rules checklist with no unprovable strength meter. |
| 510 | `ChoiceCards` | `choice-cards.ts`, `choice-cards.css` | Native radio (`single`) and checkbox (`multiple`) inputs presented as accessible cards with optional picture, badge, and description. |
| 511 | `SurveyGrid` | `survey-grid.ts`, `survey-grid.css` | Semantic table of native radio groups per question on desktop; CSS stacks rows into cards with visible scale labels under `40rem` for phone usability. |
| 512 | `Rating` | `rating.ts`, `rating.css` | Star and number rating variants built on native radio buttons with native arrow-key navigation and optional clear button. |
| 513 | `UnitField` | `unit-field.ts`, `unit-field.css` | Fixed unit (`aria-describedby` spoken unit note) or selectable units (`<select>`), submitting an exact decimal string and the unit code. The number stays the same when the unit changes. |
| 514 | `UkrainianNameField` | `ukrainian-name-field.ts`, `ukrainian-name-field.css` | Surname (`family-name`), first name (`given-name`), and optional patronymic (`additional-name`); pasting a 2- or 3-part full name splits it into parts, with a visible notice and undo. |
| 515 | `AddressField` | `address-field.ts`, `address-field.css` | Region (`address-level1`), city (`address-level2`), street (`address-line1`), building (`address-line2`), postcode (`postal-code`) with a 5-digit default or the application's own pattern. |
| 532 | `ConsentField` | `consent-field.ts`, `consent-field.css` | Never ticked in advance; computes synchronous FIPS 180-4 SHA-256 over UTF-8 text; submits version + hash only when checked; auto-unticks and announces if text or version changes. |
| 534 | `SlugField` | `slug-field.ts`, `slug-field.css` | Derives Latin slugs from `source` until manual edit, never changes a slug that the application supplied, using the shared `transliterateUkrainian` (KMU Resolution #55) helper from `@umstack/core/transliterate`, plus a "Follow title" re-sync button. |

## Rules set by the review

- **Unit change (513).** The number is not converted: "5 kg" becomes "5 g". The field cannot know the ratio between two units of the application, and a silent conversion would change what the person typed. An application that wants a conversion does it in `onUnitChange`.
- **Exact numbers (513).** `value`, `min`, `max`, and `step` are compared as decimal strings, so `0.1 + 0.2` errors cannot appear. `1,234` is a decimal in Ukrainian and a grouped number in English; `locale` decides.
- **Patronymic (514).** There is no option to require it. Some people have none, and a form must not block them.
- **Name paste (514).** Two or three words are split only when the other parts are empty and the order is clear. Otherwise the text stays where it was pasted.
- **Consent (532).** The hash covers the `text` prop as UTF-8 without any change, and the page shows the same text with its line breaks. The browser can send any value, so the server compares the hash with its own copy of that version.
- **Password (509).** The value is only in the property of the native input. `um-value-change` from `um-password-field` crosses the whole page, so it has no password in it. The password is hidden again before the form is sent.
- **Postcode pattern (515).** A postcode over 12 characters is refused before the pattern runs, so a slow pattern cannot freeze the page.
- **Slug (534).** A given `value` or `defaultValue` counts as edited by hand, because changing a published address breaks its links.
- **Text fields in controlled mode.** When the application returns the same or a corrected value after each key, the caret stays where it was. `packages/core/src/field-edit.ts` holds this rule for every text field of the group.

## Shared helpers and strict CSP

- `packages/core/src/slug-field.ts` reuses `transliterateUkrainian` from `packages/core/src/transliterate.ts` (landed via `merge/umstack-250`), avoiding any duplicate transliteration table.
- `packages/web/src/elements/um-tag-input.ts` renders the remove icon with `createSvgIcon` (no `innerHTML` sink), and all 12 Angular form-basics components rely on their package CSS `display: block` host rules without inline `style` host attributes so they pass strict CSP and Trusted Types checks.

## Verification limits

- Unit tests, cross-adapter contract tests (all 7 adapters), package builds, typechecks, Oxlint, Knip, component doc checks, and RTL direction checks run in Node/jsdom.
- Playwright (`e2e/form-basics.spec.ts`) and visual scenes (`playground/visual/scenes/*.tsx`) were written and typechecked but not executed in a browser per repository instructions until the owner requests browser runs.
