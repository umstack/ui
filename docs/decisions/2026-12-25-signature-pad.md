# Add a signature pad that draws in SVG and accepts a typed name

Date: 2026-12-25

The request is item 341 in the owner's to-do list: draw with mouse, touch, or pen, smooth lines,
undo and clear, SVG and PNG output, a form value, sharp on dense screens, a drawing that survives
a resize and a theme change, an equal way for people who cannot draw, and a clear statement that
the picture is not a qualified electronic signature. The choices below were made during
implementation, not by the owner.

## Decision

`SignaturePad` ships in Web Components and all six framework adapters.

- `packages/core/src/signature.ts` reads and writes the value, smooths strokes, and makes a PNG.
- `packages/core/src/signature-pad.ts` holds the state, the render model, and the DOM wiring, in the
  same shape as ColorPicker. Adapters only render the view.
- `packages/core/test-support/signature-pad-contract.ts` runs against all seven adapters.

The user-facing contract is in [signature-pad.md](../components/signature-pad.md).

## Reasoning and boundaries

- **SVG instead of canvas.** A canvas needs redrawing after each resize, density, or theme change.
  An SVG path with `currentColor` in a fixed box needs none of that code, and it renders on the server.
- **One SVG string is the value** for drawn and typed signatures. It can be stored and shown without
  this library. A JSON list of points would need a renderer everywhere.
- **The value is read strictly.** Only text this component writes is accepted, and adapters render the
  parsed path or name, never the markup. A stored value therefore cannot inject anything.
- **The text field is always visible, with no draw/type switch.** A switch hides the equal way behind
  one more step. The field also gives native validation a control that can take focus.
- **Undo stores earlier values, not strokes.** It then also covers typing, clearing, and swapping
  between the two ways.
- **Live strokes skip the framework.** Core updates one path element during a pointer move. Adapters
  render once, when the stroke ends.
- **No new dependency.** `signature_pad` is the usual library, but it is canvas-based and would still
  need the form, typing, and accessibility parts.
- **ARIA pattern:** there is none for a signature. The field is a labelled group of native controls
  around an [`img`](https://www.w3.org/TR/wai-aria-1.2/#img).

Not included: pressure-sensitive width, color or width controls, uploading a picture, embedded fonts,
and any cryptographic signing.

## Verification

Core tests cover the value format, refused markup, smoothing, undo, ownership, and PNG drawing calls on
a stubbed canvas. The shared contract covers drawing at two pad sizes, palm and pen handling, typing,
forms, reset, validation, locked states, translations, and rejected changes in jsdom.

No browser was run. Real pointer input, palm rejection, scrolling around the pad, the PNG picture,
script fonts, forced colors, layout, and screen-reader output are unverified.
