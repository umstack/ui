# `um-*` fields in a plain HTML form

A `um-*` field puts a real form control on the page, so a normal `<form>` needs no extra code: the browser sends the value, resets it and checks it.

```html
<form method="post" action="/apply">
  <um-input name="email" type="email" label="Email" required></um-input>
  <um-select name="faculty" label="Faculty" value="cs" options='[{"value":"cs","label":"Computer Science"}]'></um-select>
  <um-button type="submit" name="intent" value="save">Save</um-button>
  <um-button type="reset">Reset</um-button>
</form>
```

## Errors from the server

Send the page again with the typed `value` and an `error-message`:

```html
<um-input name="email" type="email" label="Email" value="olena" error-message="Enter a valid email address."></um-input>
```

The field shows the text, connects it to the control with `aria-describedby` and marks the control as invalid.

These fields have no `error-message`: `um-checkbox`, `um-switch`, `um-radio-group` and `um-input-otp`. Show the error beside them, for example in a `um-alert`.

## What the test covers

[html-form-participation.test.ts](../../packages/web/src/__tests__/html-form-participation.test.ts) finds every registered element with a `name` attribute, so it picks up new fields by itself. For each one it checks in jsdom that:

- the first value and an edited value reach `FormData`;
- a reset brings back the first value;
- an empty `required` field stops the submit;
- the error text is shown, connected and marks the field as invalid;
- a `disabled` field sends nothing, and a `readonly` field still sends its value.

Exceptions need a reason in [html-form-exceptions.ts](../../packages/web/src/__tests__/html-form-exceptions.ts). An exception that is no longer true fails the test.

- `um-upload` is not edited in the test, because jsdom cannot fill a file field.
- `um-input-otp` and `um-slider` have no `required`. Check the length of a code on the server.
