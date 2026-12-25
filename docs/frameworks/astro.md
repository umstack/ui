# Astro 7

Example: [examples/astro/](../../examples/astro/). It is built and served with Astro 7.5 by `pnpm build:examples astro`.

There are three ways to use the library. They work together on one page.

| Way | JavaScript in the browser |
| --- | --- |
| Classes of `@umstack/core` on plain HTML, such as `card` and `card-body` | None |
| `um-*` elements from `@umstack/web` | The elements you import |
| Components of an adapter, such as `@umstack/react`, as an island | The framework and the components you use |

## Setup

```sh
npm install @umstack/core @umstack/web
```

Import the styles once, in the layout ([BaseLayout.astro](../../examples/astro/src/layouts/BaseLayout.astro)):

```astro
---
import '@umstack/core/css'
---
```

## `um-*` elements

Import each element in a `<script>` of the page:

```astro
<um-alert color="primary" title="Saved"></um-alert>

<script>
  import '@umstack/web/alert'
</script>
```

The element draws its content when the script runs. Close every tag: Astro 7 does not repair HTML.

## Islands

Install the integration of the framework, for example `npx astro add react`, and add the packages to `noExternal`:

```js
export default defineConfig({
  integrations: [react()],
  vite: {
    resolve: { noExternal: [/^@umstack\//] },
  },
})
```

Without `noExternal`, the build stops with `Unknown file extension ".css"`. The components import their own styles, and Node cannot load a `.css` file, so Vite has to process the packages.

Then use the component with a `client:` directive: `<ContactIsland client:visible />`.
