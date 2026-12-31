# MoneyField

`MoneyField` is available in every adapter from the main export and the `/money-field` subpath (`UmMoneyField` in Angular, `um-money-field` in Web Components). See the [generated guide](money-field/AGENTS.md) for one example per framework. It is a [NumberInput](number-input/AGENTS.md) with a currency: the frame, sizes, colors, label placements, and step buttons are the same. Import `number-input.css` next to `money-field.css` when you select stylesheets one by one.

## Value

The value is a decimal string with a dot and exactly the currency's decimal places: `1234.50` in UAH, `1235` in JPY, `1.250` in KWD. An empty field is an empty string. The amount never becomes a JavaScript number, so `0.10 + 0.20` problems and lost digits above 9,007,199,254,740,991 cannot occur.

A string was chosen over minor units because it stays readable in JSON and in a form, maps directly to `decimal` and `numeric` columns, and does not depend on both sides agreeing how many decimal places a currency has. Convert it where minor units are needed:

```ts
import { fromMinorUnits, toMinorUnits } from '@umstack/core'

toMinorUnits('1234.50', 'UAH') // 123450n
fromMinorUnits(123450n, 'UAH') // '1234.50'
```

Add and compare amounts as minor units or with `compareDecimals`. `parseFloat` brings the rounding problem back. `formatMoney(value, currency, locale)` shows an amount elsewhere on the page.

`value` and `currency` are controlled; `defaultValue` and `defaultCurrency` are not. Edits call `onValueChange` and `onCurrencyChange` (`update:value` and `update:currency` in Vue, `valueChange` and `currencyChange` in Angular). When one edit changes both, the currency is reported first. Web Components have no controlled mode: read or assign `.value` and `.currency`, and listen for `um-value-change` and `um-currency-change`.

While the text is not a readable amount, the value is an empty string. The previous amount is never kept behind an incorrect text.

## Reading typed and pasted text

Text is left alone while someone types, and formatted for `locale` when the edit ends. Both `,` and `.` work as the decimal point in every language, and these are understood too:

- `1 234,50`, `1,234.50`, `1.234,50`, `1'234.50`, with ordinary or non-breaking spaces;
- a symbol, code, or name before or after the amount: `₴`, `UAH`, `грн`, `US$`;
- `-5`, `−5`, `5-`, and the accounting form `(5.00)`;
- digits of other scripts, such as `٣٫٥`.

When both marks appear, the last one is the decimal point. A single mark before three digits is ambiguous: `1,234` is 1234 where the language groups with a comma, and an error elsewhere, because guessing wrong would change the amount a thousand times.

A pasted currency is selected when it is in `currencies`, and refused otherwise. `$` means the current currency when that uses the sign, or else the first listed one that does.

## Currency

`currency` fixes it, and the symbol stands on the side where the language writes it. `currencies` with two or more codes adds a native select. Changing the currency keeps the amount. Decimal places the new currency does not have are reported, not rounded.

Decimal places follow ISO 4217 from a table in core. Browsers' `Intl` data differs between engines and follows cash habits for some currencies.

## Limits and negative amounts

`min`, `max`, and `step` are decimal strings in the current currency. The component does not convert them, so change them together with the currency. An amount outside the limits stays as typed, is reported to the owner, and blocks native submission. The step buttons and arrow keys stop at the limits.

Amounts below zero are an error unless `allowNegative` is set or `min` is negative.

## Forms and validation

`name` submits the decimal string and `currencyName` the currency code. `required`, `disabled`, `readOnly`, and native reset work as in the other fields. `errorMessage` marks the field invalid but does not block submission. `validationBehavior="aria"`, or a form with `novalidate`, shows messages without blocking, so validate on the server as well.

## Accessibility

- The field is a native text input with `inputmode="decimal"`. Some phone keypads have no minus key; a pasted minus works, and so do the step buttons.
- A fixed currency is read as the field's description by its full name. The select and the step buttons repeat the field's label, for example "Course price: Currency".
- Steps and currency changes are announced with the currency's name. Typing is not.
- The amount is always written left to right, so its minus sign stays in front on right-to-left pages.
- Built-in text follows the [language of the page](./localization.md) and is English without a language pack. `labels` replaces single texts (a property in Web Components). `{example}`, `{digits}`, `{currency}`, `{currencies}`, `{min}`, and `{max}` are filled in where the default text uses them.

## Limits

- Pass `locale` when rendering on a server. The default is the runtime's language, which can differ from the reader's.
- There is no exchange rate conversion.
