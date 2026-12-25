# TanStack Form

Example for React: [examples/tanstack-form/](../../examples/tanstack-form/). `pnpm build:examples tanstack-form` type-checks and builds it with TanStack Form 1.33 and Zod 4.6, then fills in the form.

## Validation

TanStack Form takes a Zod or Valibot schema directly. Do not install `@tanstack/zod-form-adapter`.

```tsx
const form = useForm({
  defaultValues: { fullName: '', email: '' },
  validationLogic: revalidateLogic({ mode: 'submit', modeAfterSubmission: 'change' }),
  validators: { onDynamic: schema },
  onSubmit: ({ value }) => save(value),
})
```

With this `validationLogic`, errors appear at the first submit and disappear while the person corrects the field.

## A field

```tsx
<form.Field name="email">
  {(field) => (
    <Input
      name={field.name}
      label="Email"
      value={field.state.value}
      onValueChange={field.handleChange}
      onBlur={field.handleBlur}
      errorMessage={field.state.meta.isTouched ? field.state.meta.errors[0]?.message : undefined}
    />
  )}
</form.Field>
```

`Checkbox` has no error text. Show its error in an `Alert`, as [RegistrationForm.tsx](../../examples/tanstack-form/src/RegistrationForm.tsx) does.

## Other frameworks

Only the React version is an example that we build. The props of the other packages are:

| Package | Text field | Select | Checkbox |
| --- | --- | --- | --- |
| `@umstack/react`, `@umstack/solid` | `value`, `onValueChange` | `value`, `onSelectionChange` | `checked`, `onValueChange` |
| `@umstack/vue` | `:model-value`, `@update:model-value` | `:value`, `@update:value` | `:model-value`, `@update:model-value` |
| `@umstack/svelte` | `bind:value={() => field.state.value, field.handleChange}` | `value`, `onSelectionChange` | `checked`, `onValueChange` |
| `@umstack/angular` | `[value]`, `(valueChange)` | `[value]`, `(selectionChange)` with `$event.value` | `[checked]`, `(checkedChange)` |

Vue, Svelte and Angular fields have no blur event. Listen for `focusout` on an element around the field.
