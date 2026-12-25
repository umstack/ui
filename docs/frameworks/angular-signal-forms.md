# Angular 22 Signal Forms Recipe (`@angular/forms/signals`)

Target versions reviewed on 2026-12-25: **Angular `22.3+`**, **`@angular/forms/signals`** (stable in Angular 22), **`@umstack/angular`**.
Runnable example: [examples/angular-signal-forms/](../../examples/angular-signal-forms/).

## Two ways to connect `@umstack/angular` to Signal Forms

### 1. Direct signal binding (zero wrapper components)

Every `@umstack/angular` control accepts signal inputs and emits change outputs, so you can bind any field tree node directly:

```html
<um-select
  name="department"
  label="Department"
  [options]="departments"
  [value]="registrationForm.department().value()"
  (selectionChange)="registrationForm.department().value.set($event.value)"
/>
```

### 2. Native `[formField]` directive via `FormValueControl` / `FormCheckboxControl`

Angular 22's `[formField]` directive connects directly to components implementing:
- `FormValueControl<T>`: exposes `readonly value = model<T>(...)`
- `FormCheckboxControl`: exposes `readonly checked = model<boolean>(false)` and must **not** declare a `value` property

Because `UmInput` uses an `input()` + `output()` pair (so controlled owners can reject edits) and `UmCheckbox` also exposes a native HTML `value` attribute input, wrap them in a 15-line standalone bridge component (see [signal-form-controls.ts](../../examples/angular-signal-forms/src/signal-form-controls.ts)) whenever you want `[formField]="registrationForm.email"` syntax:

```html
<app-signal-input
  label="Email"
  [formField]="registrationForm.email"
  [errorMessage]="firstError(registrationForm.email)"
/>
```

Note: Do not add a static `name="..."` attribute alongside `[formField]` — Angular 22's template compiler (`NG8022`) manages `name`, `disabled`, `readonly`, and `required` directly from the bound `FieldState`.

Use `submit(this.registrationForm, async (current) => { ... })` in your `(submit)` handler to mark fields touched, run all schema rules (`required`, `email`, `minLength`), and execute your save handler only when valid.
