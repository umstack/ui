# Plain HTML `<form>` Participation for `um-*` Fields

Automated contract test: [packages/web/src/__tests__/html-form-participation.test.ts](../../packages/web/src/__tests__/html-form-participation.test.ts).
Exceptions manifest: [packages/web/src/__tests__/html-form-exceptions.ts](../../packages/web/src/__tests__/html-form-exceptions.ts).

## What is verified automatically

Every registered `um-*` element whose `observedAttributes` includes `name` is discovered from [packages/web/src/register.ts](../../packages/web/src/register.ts) and verified inside a plain native `<form>` (without `<um-form>`):

1. **Initial and edited values** appear under `name` in `new FormData(form)` (including Ukrainian text).
2. **`form.reset()`** restores initial values.
3. **Constraint validation** (`required`) blocks `form.requestSubmit()` and makes `form.checkValidity()` return `false` when empty.
4. **Error round-tripping** via `error-message` (and `validation-state="invalid"` where supported) renders visible error text and marks controls invalid (`aria-invalid="true"` or `data-invalid="true"`).
5. **`disabled` vs `readonly`:** disabled controls are omitted from `FormData`, while `readonly` controls still submit their value.
6. **Submitter & reset buttons:** `<um-button type="submit" name="intent" value="...">` submits via `new FormData(form, submitter)`, and `<um-button type="reset">` resets the form.

New form fields added to `@umstack/web` are picked up automatically by the discovery test; non-field `name` attributes and temporary limitations must be documented in `html-form-exceptions.ts`.
