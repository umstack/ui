# TanStack Form v1 Recipe

Target versions reviewed on 2026-12-25: **`@tanstack/*-form` `1.33+`**, **Zod `4.6+`** (Standard Schema), **`@umstack/react`** (plus Vue, Svelte, Solid, Angular equivalents).
Runnable React example: [examples/tanstack-form/](../../examples/tanstack-form/).

## Key 2026 pattern: Standard Schema without adapters

TanStack Form v1 accepts Standard Schema validators (such as Zod 3.24+ / Zod 4 or Valibot) directly inside `validators` — do **not** install the deprecated `@tanstack/zod-form-adapter`.

Use `revalidateLogic({ mode: 'submit', modeAfterSubmission: 'change' })` so errors appear on first submit and clear immediately as the user edits each field.

## Mapping `form.Field` to umstack controls

| Adapter | Bind value | Update value | Show error |
| --- | --- | --- | --- |
| React (`@umstack/react`) | `value={field.state.value}` / `checked={field.state.value}` | `onValueChange={field.handleChange}` (`onSelectionChange` on `Select`) | `errorMessage={error}` + `validationState={error ? 'invalid' : undefined}` |
| Vue (`@umstack/vue`) | `:model-value="field.state.value"` | `@update:model-value="field.handleChange"` | `:error-message="error"` |
| Svelte (`@umstack/svelte`) | `value={field.state.value}` | `onValueChange={field.handleChange}` | `errorMessage={error}` |
| Solid (`@umstack/solid`) | `value={field().state.value}` | `onValueChange={(v) => field().handleChange(v)}` | `errorMessage={error}` |
| Angular (`@umstack/angular`) | `[value]="field.state.value"` | `(valueChange)="field.handleChange($event)"` | `[errorMessage]="error"` |

Always pass `onBlur={field.handleBlur}` on text inputs and guard error display with `field.state.meta.isTouched` so untouched fields stay calm until blurred or submitted.
