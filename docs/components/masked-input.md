# MaskedInput

`MaskedInput` is available in every adapter from the main export and the `/masked-input` subpath (`UmMaskedInput` in Angular, `um-masked-input` in Web Components). See the [generated guide](masked-input/AGENTS.md) for one example per framework.

## When a mask is the wrong choice

A mask refuses characters without a word, so it only suits text with one fixed shape that the user copies or knows by heart.

- **Names, addresses, titles, comments:** no fixed shape exists. Real names have hyphens, apostrophes, spaces, one letter, or five words. Use `Input` or `Textarea`.
- **Email, URLs, passwords, search:** use `Input` with the matching `type`, or `SearchInput`.
- **Amounts and quantities:** use `NumberInput`. Digits group from the right, and the length varies.
- **Choosing a date:** use `DateInput` or `DatePicker`. They follow the user's locale, announce each part, and know which dates exist. The `date` mask is for a date copied from a document in one known order.
- **Codes with several valid lengths**, such as IBANs of many countries: use `Input` and check on submit.

## Masks

| `mask` | Shape | Raw value |
| --- | --- | --- |
| `edrpou` | 8 digits (ЄДРПОУ) | `12345678` |
| `rnokpp` | 10 digits (РНОКПП) | `1234567890` |
| `iban` | `UA21 3223 1300 0002 6007 2335 6600 1`, Ukrainian accounts only | `UA213223130000026007233566001` |
| `date` | `12.03.2024`, day first | `12032024` |
| a pattern | `#` digit, `@` letter of any alphabet, `*` either; anything else is a separator; `\#` is a plain `#` | filled slots |
| a definition | `{ pattern, slots, prefix, placeholderChar, pad, inputMode, parse }` | prefix and filled slots |

A custom slot is a regular expression, or `{ accept, transform }`:

```ts
const plate = { pattern: 'ЛЛ #### ЛЛ', slots: { Л: { accept: /\p{L}/u, transform: char => char.toUpperCase() } } }
```

`prefix` is fixed text that belongs to the value, such as `UA`. Separators do not. `pad` completes a short group when its separator is typed, so `1.` becomes `01.` in a date. `parse` rewrites pasted and autofilled text, or refuses it by returning an empty string. The `date` mask uses it to read `2024-03-12` and `1.3.2024`; the `iban` mask uses it to refuse foreign IBANs, whose digits would otherwise look Ukrainian.

In Web Components, assign a definition to the `mask` property. The attribute takes a preset name or a pattern.

## Values

Every edit reports three things: `value` (raw), `masked` (as shown), and `complete` (every slot is filled).

| Adapter | Event |
| --- | --- |
| React, Remix, Solid, Svelte | `onValueChange(value, { value, masked, complete })` |
| Vue | `update:value` with the raw value, `valueChange` with both arguments |
| Angular | `valueChange` with the raw value, and `maskChange` with all three just before it |
| Web Components | `um-value-change` with all three in `event.detail`; also `.value`, `.maskedValue`, `.complete` |

`value` is controlled: the owner supplies the accepted value, and a refused edit is undone with its caret. Use `defaultValue` otherwise. Web Components have no controlled mode. A value from the owner may contain separators.

**`complete` does not mean valid.** The mask accepts `99.99.9999` and a tax number with a wrong check digit. Check those in the application and show the result in `errorMessage`.

## Editing

- The browser makes each edit, and the mask then corrects the text. Paste, autofill, dictation, and on-screen keyboards need no special support.
- Characters that do not fit are skipped. If nothing in the edit fits, the text and the selection stay as they were. A full field refuses more, as with `maxlength`.
- Backspace and Delete pass over separators and remove the character behind them.
- Deleting from the middle closes up the rest. When the rest does not fit there, such as digits in letter slots, a `_` marks the gap, and typing fills it. The raw value then contains `_` and `complete` is false.
- Text from an input method is masked when its composition ends, because changing it earlier loses characters. On Android, letters can therefore stay unformatted until the word is finished.
- Undo and redo work from the keyboard, on any layout, and from the menu while the browser offers it. The history is the field's own, since browsers drop theirs when a script changes the text.

## Forms

The form receives the raw value under `name`. `submitValue="masked"` sends the shown text. The visible input has no `name`, so set `autoComplete` for autofill. A half-filled value blocks native submission with `incompleteMessage`; an empty string turns that off. `errorMessage` marks the field invalid and does not block. `required`, `disabled`, `readOnly`, and reset work as in the other fields.

## Accessibility

- Give the field a `label`, and describe the format in `description`. A placeholder disappears and is often not announced.
- Refused characters are not announced, as with `maxlength`. The description is what tells people what fits.
- The text runs left to right on right-to-left pages, because the parts of a code must not change places. It is aligned to the right there.
- The only built-in text is one browser message. It follows the [language of the page](./localization.md); `incompleteMessage` replaces it.

## Without the component

```ts
import { InputMaskController, maskValue } from '@umstack/core'

maskValue('iban', 'UA213223130000026007233566001').masked // for a table or a server page
const controller = new InputMaskController(input, { mask: 'date' }, { onValueChange: ({ value }) => save(value) })
controller.dispose()
```
