# Check phone number length only, and let the application add more

Item 338 asked for a phone field with a country picker, formatting while typing, and one
international value. It left the depth of validation open.

## Decision

`PhoneField` ships in Web Components and all six framework adapters with no runtime
dependency. It checks the number of digits for the country. A `validate` function adds a
stricter check, and the application decides when to load the library behind it.

- `packages/core/src/phone-countries.ts` holds calling codes, lengths, digit groups, trunk
  prefixes, and distinguishing first digits for 245 regions in about 5 KB.
  `scripts/generate-phone-countries.mjs` derives it from libphonenumber (Apache 2.0).
- `packages/core/src/phone.ts` parses and formats. `packages/core/src/phone-field.ts` holds the
  state, the render model, and the DOM wiring, in the same split as
  [ColorPicker](2026-12-24-color-picker.md).
- `packages/core/test-support/phone-field-contract.ts` runs against all seven adapters.

The user-facing contract is in [phone-field.md](../components/phone-field.md).

## Reasoning and boundaries

- **Length, not full rules.** Most mistakes are a missing or an extra digit. Full rules need
  large metadata that goes out of date, and a stale copy rejects real numbers. They still
  cannot prove that a number is in use.
- **A function, not a bundled validator.** A second entry point would tie every release to
  numbering-plan updates.
- **No flags.** Emoji flags do not draw on Windows, a flag is not a language, and some are
  disputed. ISO letters, the name, and the calling code identify the country.
- **Names from `Intl`.** The list and its order follow `locale`. English names also match in
  search.
- **No guessed country.** A language does not tell where a phone is registered. A wrong guess
  produces a wrong number that looks right.
- **The value follows typing, even when incomplete.** Validity blocks submission. An empty value
  until the last digit would hide progress from the owner.
- **Errors wait until the user leaves the field.** Every number is too short while it is typed.
- **The popup is a dialog with a combobox.** It follows the WAI-ARIA
  [combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/) pattern with a
  [listbox](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/). The dialog is not modal, so
  it does not trap focus as the
  [modal dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) pattern does.
- **Own formatting.** The general mask helper (item 339) has fixed patterns; here the pattern
  changes with the country.

Two entries differ from libphonenumber: Ukrainian numbers are grouped `67 123 45 67`, as people
write them, and Belarus uses the trunk prefix `80` that callers dial.

Not included: extensions, several numbers in one field, short and emergency numbers, and
sending a confirmation code.

## Verification

The parser was compared with libphonenumber for every region. The differences are listed as limits
in the contract. Core unit tests and the shared contract cover typing, the cursor, pasting, forms,
validation, the keyboard, and announcements in jsdom.

No browser was run. Popup placement, layout, forced colors, touch targets, right-to-left
painting, mobile keyboards, autofill, and screen-reader output are unverified.
