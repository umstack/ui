# Keep money exact in MoneyField

Item 340 of the owner's list asked for an amount field with a fixed or selectable currency, formatting by language, both decimal marks, understood pastes, limits, and an exact value, built on NumberInput.

## Decision

`MoneyField` ships in Web Components and all six framework adapters. It uses NumberInput's markup and stylesheet and adds a symbol or a native currency select.

- `packages/core/src/money.ts` holds exact decimals on `BigInt`, formatting, and text parsing.
- `packages/core/src/money-field.ts` holds the state, the render model, and the DOM wiring that adapters bind, in the same shape as ColorPicker.
- `packages/core/src/field-lifecycle.ts` holds the focus, reset, and `novalidate` handling that ColorPicker had. Both fields now use it.
- `packages/core/test-support/money-field-contract.ts` runs against all seven adapters.

The user-facing contract is in [money-field.md](../components/money-field.md).

## Reasoning and boundaries

- **The value is a decimal string.** A number cannot hold it exactly. Minor units as `BigInt` cannot be written to JSON, and as a number they mean something different when two systems disagree about decimal places. `toMinorUnits` and `fromMinorUnits` convert at the edge.
- **NumberInput itself is not wrapped.** Its value and stepping are numbers (`stepNumberValue` uses `parseFloat`), and it has no formatting step. The shared parts are its frame, sizes, and buttons.
- **ISO 4217 digits come from a table.** `Intl` follows CLDR, which gives IQD no decimal places, for example, and changes between browser versions. The same amount must not depend on the browser.
- **Nothing is rounded, clamped, or guessed.** Extra decimal places, a refused currency, and an ambiguous `1,234` are explained instead. This follows ColorPicker, which keeps unreadable text.
- **Unreadable text reports an empty value.** ColorPicker keeps the last color in the owner's state. A stale amount could be charged, so here the owner always has what the form would submit.
- **A single grouping mark before one or two digits is a decimal point.** That is what makes `1,23` work in English and `1.23` in German. Yen and other currencies without decimal places read it as grouping, so deleting a digit from `1,234` is not an error.
- **The symbol stands outside the text.** The caret and Backspace cannot damage it, and copying gives a plain amount.
- **Step buttons keep focus.** NumberInput moves it to the input, which opens the keyboard on a phone. A status line announces the new amount instead.
- **No `role="spinbutton"`.** The formatted text already is the value, as in NumberInput. The [spinbutton pattern](https://www.w3.org/WAI/ARIA/apg/patterns/spinbutton/) would add number attributes that cannot hold large amounts exactly.

Not included: conversion between currencies, separate limits per currency, custom decimal places, and cryptocurrencies.

## Verification

Core tests cover parsing, a round trip through 13 locales and five currencies, amounts beyond safe integers, and ownership. The shared contract covers names, forms, reset, validation, disabled and read-only states, stepping, and announcements in jsdom. Web skips the controlled-owner case because it has no controlled mode.

The visual scene `playground/visual/scenes/money-field.tsx` has no committed images yet, so the visual regression job fails until `pnpm test:visual --update -g money-field` is run and the images are reviewed.

No browser was run. Layout, the native select popup, phone keyboards, right-to-left alignment, both themes, forced colors, and screen-reader output are unverified.
