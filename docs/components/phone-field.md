# PhoneField

`PhoneField` is available in every adapter from the main export and the `/phone-field` subpath (`UmPhoneField` in Angular, `um-phone-field` in Web Components). See the [generated guide](phone-field/AGENTS.md) for one example per framework.

## Parts

| Part | Element | Why |
| --- | --- | --- |
| Number | `input type="tel"` with `autocomplete="tel"` | Phones show the dial pad, and the browser can fill in a saved number. |
| Country | `button` with the code and calling code, such as `UA +380` | A native `select` cannot be searched, and 245 countries are too many to scroll. |
| Country list | A `popover` with a search input (`role="combobox"`) and a listbox | The list opens above everything else and is not cut off by its container. |
| Submitted value | `input type="hidden"` | The form always receives the international number, not the formatted text. |

There are no flags. The button shows letters, and the list shows the country name and its calling code.

## Value

The value is `+` and digits, such as `+380671234567`, or an empty string. It contains what has been typed so far, so it can be incomplete: check validity before using it outside a form. It is empty while no country is known.

- `067 123 45 67`, `67 123 45 67`, and `+380 67 123 45 67` give the same value when the country is Ukraine. The leading zero disappears when the user leaves the field.
- A pasted or autofilled international number selects its country, also when it starts with `00` or has `(0)`, dashes, or an extension. An extension is dropped.
- A typed `+` starts an international number. The country follows the digits, and its code moves into the button when the user leaves the field.
- Choosing another country keeps the typed number. Clearing the number keeps the country.

`value` is controlled: an edit calls `onValueChange` (`update:value` and `valueChange` in Vue, `valueChange` in Angular), and the owner supplies the accepted value. A rejected number is restored when the edit ends. Use `defaultValue` for uncontrolled state. `onCountryChange` (`countryChange` in Vue and Angular) reports the ISO code. Web Components have no controlled mode: read or assign `.value`, and listen for `um-value-change` and `um-country-change`.

`parsePhoneNumber(text, country?)` and `formatPhoneNumber(value)` from `@umstack/core` do the same work without the field, for example to show a stored number.

## Countries and languages

`locale` sets the language of country names, which come from the browser through `Intl.DisplayNames`. The library ships none. Search accepts the shown name, the English name, the ISO code, and the calling code.

`countries` limits the list. A number from another country is then an error. `defaultCountry` selects a country while there is no number. Without it the field shows no country and asks for one; it never guesses from the language.

Built-in text and the default `locale` follow the [language of the page](./localization.md). `labels` replaces single texts (a property in Web Components).

## Validation

The built-in check compares the number of digits with the landline and mobile lengths of the country. It finds missing and extra digits. It does not know whether an operator code exists, and it rejects service numbers of other lengths, such as some toll-free lines.

Pass `validate` for a stricter check. It runs after the length check and returns a message or nothing. Load a large library only on the page that needs it:

```ts
let validate: ((value: string) => string | undefined) | undefined

import('libphonenumber-js/max').then(({ isValidPhoneNumber }) => {
  validate = value => isValidPhoneNumber(value) ? undefined : 'This number does not exist.'
  // Pass the new function to the field.
})
```

Only a message or a call can prove that the number works and belongs to the user.

Errors appear after the user leaves the field or submits the form. `name`, `required`, `disabled`, `readOnly`, and native reset work as in the other fields. `errorMessage` marks the field invalid but does not block submission. `validationBehavior="aria"`, or a form with `novalidate`, shows messages without blocking.

## Accessibility

- The country button's name includes the choice, for example "Country: Ukraine, UA +380".
- Enter, Space, or an arrow key opens the list and moves focus to the search. Arrows and Page Up/Down move through the results, Enter chooses, Escape closes and returns to the button, and Tab closes. After a choice, focus moves to the number.
- A polite status announces the number of results, and a country recognized from the number.
- The number reads from left to right on right-to-left pages.

## Limits

- Formatting changes the text from code, so the browser's own undo does not work reliably in this field.
- Each country has one digit grouping. Some landlines are usually written another way, for example in London.
- Argentine mobile numbers in the domestic `011 15…` form are not understood. The international form is.
- Some territories share a calling code with a larger country, and their first digits do not tell them apart. Such a number shows the larger country; the submitted value is still right.
