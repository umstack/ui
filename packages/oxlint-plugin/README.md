# @umstack/oxlint-plugin

[Oxlint](https://oxc.rs/docs/guide/usage/linter) rules for applications that use umstack. They report
mistakes that TypeScript accepts but that break at run time or for people who use assistive technology.

```sh
pnpm add -D @umstack/oxlint-plugin oxlint
```

Oxlint 1.98 or newer is required. Extend the recommended config. It turns on every rule as an error, except
`no-deprecated-props` and `no-raw-colors`, which only warn:

```jsonc
// .oxlintrc.json
{
  "extends": ["./node_modules/@umstack/oxlint-plugin/recommended.json"]
}
```

In a TypeScript config, import the same file:

```ts
// oxlint.config.ts
import { defineConfig, type OxlintConfig } from 'oxlint'
import umstack from './node_modules/@umstack/oxlint-plugin/recommended.json' with { type: 'json' }

export default defineConfig({ extends: [umstack as OxlintConfig] })
```

The rules have no options. To choose rules yourself, list the plugin and the rules you want:

```jsonc
{
  "jsPlugins": ["@umstack/oxlint-plugin"],
  "rules": { "@umstack/button-accessible-name": "error" }
}
```

Oxlint is written in Rust. Rules from other packages run through its JavaScript plugin support, which
Oxlint still marks as alpha.

## What is covered

| Rule | React | Remix 3 | Solid 2 | Vue | Svelte | Angular | `um-*` elements |
| --- | --- | --- | --- | --- | --- | --- | --- |
| [`button-accessible-name`](#button-accessible-name) | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| [`dialog-accessible-name`](#dialog-accessible-name) | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| [`dialog-open-change`](#dialog-open-change) | Yes | Yes | Yes | Yes | Yes | Yes | – |
| [`field-accessible-name`](#field-accessible-name) | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| [`form-submit-button`](#form-submit-button) | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| [`no-deprecated-props`](#no-deprecated-props) | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| [`no-nested-interactive`](#no-nested-interactive) | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| [`no-raw-colors`](#no-raw-colors) | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| [`no-react-in-remix`](#no-react-in-remix) | – | Yes | – | – | – | – | – |
| [`remix-static-setup`](#remix-static-setup) | – | Yes | – | – | – | – | – |

`um-*` elements are checked in JSX and in Vue and Svelte templates, not in plain HTML files: Oxlint does not open
them. A `um-*` dialog changes its own `open` attribute, so `dialog-open-change` does not apply to it.

### Vue, Svelte and Angular templates

Oxlint gives a plugin only the script of a file. The plugin therefore reads the template itself, with the compiler
that your application already has (`vue`, `svelte` or `@angular/compiler`). This has some effects:

- The file is read from disk, so an editor shows new findings after you save.
- A finding in a `.vue` or `.svelte` file, or in the file of a `templateUrl`, marks the import of the component or the
  `templateUrl`. The message ends with the real place, for example `(Template: line 12.)`. In an inline Angular
  `template`, the finding marks the element itself.
- To turn a rule off for a template, put the disable comment above the marked line of the script.
- Templates get no editor suggestions and no automatic fixes.
- The compiler is loaded from the project that you lint, so its code runs, as the plugins in an Oxlint config do. Lint only
  projects that you trust.
- A `.vue` or `.svelte` file without a script, and a template in Pug, is not checked.

The rules look only at `um-*` elements and at components imported directly from an umstack package, including
subpaths, renamed imports and namespace imports. A component that your
application wraps and exports again is not recognized. When a rule cannot see enough, for example
because props are spread or a child is your own component, it stays silent.

`oxlint --fix` changes only the two old names of React dialog props that mean the same as the new ones
(see [`no-deprecated-props`](#no-deprecated-props)). Every other repair changes what the application does or how it
looks, so the rule offers an editor suggestion that you apply yourself, or only explains the problem.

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

Vue, Svelte and Angular dialogs close themselves. When `open` goes only in, your own value stays true, and the dialog
does not open a second time. Connect it in both directions, or handle the change:

```vue
<Modal :open="open">…</Modal> <!-- reported -->
<Modal v-model:open="open">…</Modal>
```

In Svelte write `bind:open`, in Angular `[(open)]="open"`.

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

### `no-deprecated-props`

Finds prop names of HeroUI and NextUI 2 that umstack spells differently, such as `isDisabled`, `isRequired`
and `onPress`. umstack ignores them.

```tsx
<Button isDisabled onPress={() => save()}>Save</Button> // reported
<Button disabled onClick={() => save()}>Save</Button>
```

An editor suggestion renames the prop. It is not an automatic fix, because the prop starts to work. There
is no suggestion when the current prop is also set, when props are spread, or when an `onPress` handler
could read the press event, which has other fields than a click event.

The React dialogs also accept `noDismiss` and `noKeyboardDismiss`, the older names of `dismissable={false}`
and `keyboardDismissDisabled`. The rule reports them, and `oxlint --fix` rewrites them. In Solid these are
the current names. `Tooltip` keeps `isDisabled`, `ToggleButton` keeps `isSelected`, and `NavbarMenuToggle`
keeps `isOpen`.

To move a whole project from HeroUI, use `library codemod heroui` from
[`@umstack/cli`](https://www.npmjs.com/package/@umstack/cli).

### `no-nested-interactive`

A button or link must not contain another button, link or field. Browsers and screen readers do not
reliably reach the inner one.

```tsx
<Link href="/courses"><Button>Open</Button></Link> // reported
<Link href="/courses">Open</Link>
```

`Dropdown` and `Popover` put their `trigger` inside a button. React and Solid use a `Button` that you pass
as that button. Remix does not, so give it only text or an icon:

```tsx
<Popover trigger={<Link href="/help">Help</Link>}>…</Popover> // reported
<Popover trigger={<Button>Help</Button>}>…</Popover> // reported in Remix
<Popover trigger="Help">…</Popover>
```

The rule is silent when one of your own components or a dialog stands between the two controls.

### `no-raw-colors`

A direct color such as `#ffffff`, `rgb(…)` or `red` stays the same in the dark theme and in your own theme.
Use a `--um-*` token. The rule reads `style` objects and strings, and the color attributes of SVG elements.

```tsx
<div style={{ color: '#006fee' }} /> // reported
<div style={{ color: 'var(--um-primary)' }} />
```

When an accent token has exactly this value in the light theme, an editor suggestion puts it in. For other
colors the message only names a token that fits the place.

The rule accepts any CSS variable together with its fallback, custom properties that you define, SVG masks,
and values that are data, such as the `defaultValue` of `ColorPicker`. Turn it off with a comment where a
color must never change, for example in a logo. It does not read stylesheets or `className`.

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
