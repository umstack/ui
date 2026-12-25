# Angular Signal Forms

Example: [examples/angular-signal-forms/](../../examples/angular-signal-forms/), an application for the Angular CLI. `pnpm build:examples angular-signal-forms` builds it with Angular 22.3 and fills in the form.

## With `[formField]`

The directive needs a component with a two-way `value` (or `checked`) signal. `UmInput` has an input and an output instead, and `UmCheckbox` also has a `value` input, which the directive does not allow. A small component connects them. Copy [signal-form-controls.ts](../../examples/angular-signal-forms/src/signal-form-controls.ts):

```html
<app-signal-input label="Email" type="email" [formField]="registrationForm.email" />
<app-signal-checkbox [formField]="registrationForm.accepted">I agree</app-signal-checkbox>
```

- The directive fills `name`, `disabled`, `readonly`, `required`, `touched` and `errors` from the field. Do not set `name` in the template: Angular reports `NG8022`.
- The `name` input must be a `string`. `input<string | undefined>()` does not match `FormValueControl`.
- `touch` marks the field when focus leaves it. Without it, errors appear only after a submit.

## Without it

Any component can also read and write the field directly:

```html
<um-select
  label="Department"
  [options]="departments"
  [value]="registrationForm.department().value()"
  (selectionChange)="registrationForm.department().value.set($event.value)"
/>
```

## Submit and reset

- `submit(this.registrationForm, async (field) => { … })` marks every field as touched and calls the function only when all rules pass.
- `this.registrationForm().reset(emptyValues)` sets the values and clears "touched". Setting only the model leaves the errors on the page.
- `UmCheckbox` has no error text. Show its error in a `UmAlert`.
