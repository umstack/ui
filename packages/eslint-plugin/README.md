# @umstack/eslint-plugin

ESLint rules for applications that use umstack. They report mistakes that TypeScript accepts but
that break at run time or for people who use assistive technology.

```sh
pnpm add -D @umstack/eslint-plugin eslint
```

ESLint 9 or 10 with a flat config is required.

```js
// eslint.config.js
import umstack from '@umstack/eslint-plugin'
import { defineConfig } from 'eslint/config'
import tseslint from 'typescript-eslint'

export default defineConfig(
  {
    files: ['**/*.{jsx,tsx}'],
    extends: [umstack.configs.recommended],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
  },
)
```

`recommended` turns on every rule as an error. The rules have no options and need no type
information. To choose rules yourself, register the plugin as `@umstack` and list them.

## What is covered

| Rule | React | Remix 3 | Solid 2 |
| --- | --- | --- | --- |
| [`button-accessible-name`](#button-accessible-name) | Yes | Yes | Yes |
| [`dialog-accessible-name`](#dialog-accessible-name) | Yes | Yes | Yes |
| [`dialog-open-change`](#dialog-open-change) | Yes | Yes | Yes |
| [`field-accessible-name`](#field-accessible-name) | Yes | Yes | Yes |
| [`form-submit-button`](#form-submit-button) | Yes | Yes | Yes |
| [`no-react-in-remix`](#no-react-in-remix) | – | Yes | – |
| [`remix-static-setup`](#remix-static-setup) | – | Yes | – |

Vue, Svelte and Angular templates and `um-*` elements are not checked.

The rules look only at components imported directly from `@umstack/react`, `@umstack/remix` or
`@umstack/solid`, including subpaths, renamed imports and namespace imports. A component that your
application wraps and exports again is not recognized. When a rule cannot see enough, for example
because props are spread or a child is your own component, it stays silent.

No rule changes code automatically, because each repair changes what the application does. Two rules
offer an editor suggestion that you apply yourself.

## Rules

### `button-accessible-name`

A `Button`, `ToggleButton` or `Link` that shows only an icon needs a name. A `Tooltip` adds a
description, not a name.

```tsx
<Button iconOnly><TrashIcon /></Button> // reported
<Button iconOnly aria-label="Delete"><TrashIcon /></Button>
```

An imported component counts as an icon when it comes from an icon package such as `lucide-react`. Your
own icons count when their name starts or ends with `Icon` and the button has `iconOnly`. If such an
icon already contains a title, add `aria-label` to the button anyway or disable the rule on that line.

### `dialog-accessible-name`

`Modal` and `Drawer` take their name from `ModalHeader` and `DrawerHeader`. `AlertDialog` takes it from
`AlertDialogHeading`; `AlertDialogHeader` alone does not name it. `aria-label` and `aria-labelledby` work
for all three.

```tsx
<AlertDialog open={open} onOpenChange={setOpen}>
  <AlertDialogHeader>Delete the file?</AlertDialogHeader> {/* reported */}
</AlertDialog>
```

### `dialog-open-change`

With a controlled `open`, the dialog only asks to close. Without `onOpenChange`, Escape, the backdrop and
the close button do nothing. `onClose` runs after the dialog has closed, so it cannot close it. The one
exception is `Drawer` in React and Solid, where `onClose` is a close request.

```tsx
<Modal open={open} onClose={() => setOpen(false)}>…</Modal> // reported
<Modal open={open} onOpenChange={setOpen}>…</Modal>
```

The rule is silent when Escape is turned off. When `onClose` ignores its arguments, a suggestion renames
it to `onOpenChange`.

### `field-accessible-name`

`Checkbox`, `Radio` and `Switch` need text between their tags. `Input`, `NumberInput`, `Select`, `Slider`
and `Textarea` need a `label`. `aria-label` and `aria-labelledby` also work, except on the Remix `Input`,
`NumberInput` and `Textarea`, which accept only `label`.

```tsx
<td><Checkbox /></td> // reported
<td><Checkbox aria-label="Select row" /></td>
```

A field with a `placeholder` or an `id`, inside a `<label>`, or inside one of your own components is not
reported.

### `form-submit-button`

A native `<button>` submits its form. An umstack `Button` does not, because its default type is
`button`. The rule reports a `Button` that has no type and no handler, in a form that handles submission
and has no other submit button.

```tsx
<form onSubmit={save}><Button>Save</Button></form> // reported
<form onSubmit={save}><Button type="submit">Save</Button></form>
```

In Remix the type goes in `setup={{ type: 'submit' }}`. A suggestion adds it.

### `no-react-in-remix`

Remix 3 is not React. A file that imports `@umstack/remix` or `@remix-run/component` must not import
`react`, `react-dom` or `@umstack/react`. If you mount a React island, keep it in its own file.

### `remix-static-setup`

Remix components read `setup` once, when they mount. The rule reports a variable in `setup` that a
handler changes before it calls `handle.update()`.

```tsx
let danger = false
return () => (
  <>
    {/* reported: the color never changes */}
    <Button setup={{ color: danger ? 'danger' : 'primary' }}>Save</Button>
    {/* a new key mounts the button again */}
    <Button key={String(danger)} setup={{ color: danger ? 'danger' : 'primary' }}>Save</Button>
  </>
)
```

Some components, such as `Modal`, also accept their setup options as regular props. Those stay current, so
prefer them.

## Oxlint

The built plugin also runs through Oxlint's JavaScript plugin support, which Oxlint still marks as alpha.
It was tried once with Oxlint 1.99 and is not part of the automated tests.

```json
{
  "jsPlugins": ["@umstack/eslint-plugin"],
  "rules": { "@umstack/button-accessible-name": "error" }
}
```
