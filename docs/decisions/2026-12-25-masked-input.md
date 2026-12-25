# Add an input mask to every adapter

The owner asked for item 339: a mask with digit, letter, and custom slots that survives paste, deletion, caret moves, undo, autofill, Ukrainian letters, on-screen keyboards, and input methods, and gives the shown and the raw value.

## Decision

`MaskedInput` ships in Web Components and all six framework adapters. The [contract](../components/masked-input.md) describes its behavior.

- `packages/core/src/input-mask.ts` holds the rules without a DOM. It is the general mask helper for other fields.
- `packages/core/src/input-mask-controller.ts` binds the rules to any native text input.
- `packages/core/src/masked-input.ts` derives what the adapters render. The adapters differ only in markup and lifecycle.
- `packages/core/test-support/masked-input-contract.ts` runs against all seven adapters.

No dependency was added.

## Reasoning and boundaries

- **A separate component, not a `mask` prop on Input.** Input users would otherwise all load the mask, and Input manages its own value in a different way in each adapter.
- **Edits are read after the browser makes them.** Cancelling `beforeinput` fails on Android keyboards and autofill. Comparing the text before and after handles every source in one way.
- **The controller owns the live text.** Frameworks render the first value only. A framework that rewrites `value` moves the caret.
- **The field keeps its own undo history.** Browsers discard theirs when a script changes the text.
- **A full field refuses more instead of overwriting,** like `maxlength`. Overwriting could change a tax number without anyone noticing.
- **Gaps instead of lost characters.** In a mixed mask, closing up a deleted letter would drop the digits after it.
- **Separators appear with the next character.** Showing them early makes Backspace remove a character that the user did not type.
- **The raw value is submitted,** through a hidden input, so the server gets the same text as the callbacks.
- **`iban` is the Ukrainian format.** Other countries have other lengths. Foreign IBANs are refused, not trimmed.
- **No check digits or calendar checks.** The request was for a mask. Such checks belong to the application and may need a different message.
- **No ARIA pattern applies.** It is a native text field. The format goes in its description.

Not included: masks with several lengths, a visible guide such as `__.__.____`, a clear button, and announcing refused characters.

## Verification

Core tests cover the rules and the controller. The shared contract covers rendering, typing, forms, reset, validation, disabled and read-only states, undo, cleanup, and the controlled owner in jsdom. Web skips the controlled owner because it has no controlled mode.

No browser or device was used. Real on-screen keyboards, input methods, browser autofill, the undo menu, layout, right-to-left display, and screen-reader output are unverified. The tests imitate their event order.

The visual scene `playground/visual/scenes/masked-input.tsx` has no committed image yet, so the visual suite fails for it until someone runs `pnpm test:visual --update -g masked-input` and looks at the result.
