# Build ColorPicker around the native color input

The owner asked for a color picker, which the
[April migration design](../superpowers/specs/2026-04-15-component-migration-design.md)
had deferred as "complex multi-part".

## Decision

`ColorPicker` ships in Web Components and all six framework adapters. It combines
`input type="color"` with a text field, an optional opacity slider, and optional
swatches. There is no custom color area or hue slider.

- `packages/core/src/color.ts` parses hex, `rgb()`, `hsl()`, and CSS names, and
  formats canonical hex. It has no dependency.
- `packages/core/src/color-picker.ts` holds the state (`ColorPickerState`), the
  render model (`state.view`), and the DOM wiring (`connectColorPicker`,
  `syncColorPicker`). Adapters render the view and forward changes.
- `packages/core/test-support/color-picker-contract.ts` runs against all seven
  adapters.

The user-facing contract is in [color-picker.md](../components/color-picker.md).

## Reasoning and boundaries

- **Native first.** The browser control already covers the color area, eyedropper,
  touch, and keyboard. It cannot be empty, hold an invalid draft, show swatches
  consistently, or offer opacity in every browser, so only those parts are added.
- **Event wiring lives in core.** Earlier fields repeat reset, focus-out, and
  `novalidate` handling in each adapter. Here one function attaches it, so the
  adapters differ only in rendering.
- **An invalid draft submits an empty value.** This follows DateInput. Submitting
  the previous color would hide the mistake in a `novalidate` form.
- **`errorMessage` does not block submission.** This differs from DateInput and
  matches Input: a server error must not prevent the next attempt.
- **Transparency is refused, not removed,** when `alpha` is off. Dropping it would
  change the stored color without telling anyone.
- **Colors are named by swatch labels.** CSS names are English only, so they are
  accepted as input but never announced.
- **No semantic `color` prop.** It would be confused with the value.

Not included: gradients, wide-gamut colors, a custom popup, a clear button, and
label placement variants.

## Verification

Core unit tests cover parsing, round trips, drafts, and ownership. The shared
contract covers names, forms, reset, validation, disabled and read-only states, and
announcements in jsdom. Web skips the controlled-owner case because it has no
controlled mode.

No browser was run. The native popup, layout, forced colors, touch targets,
right-to-left slider painting, focus rings, and screen-reader output are unverified.
