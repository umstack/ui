# Nuxt 4 module (`@umstack/vue/nuxt`)

Example: [examples/nuxt/](../../examples/nuxt/). It is type-checked, built and served with Nuxt 4.7 and Vue 3.5 by `pnpm build:examples nuxt`.
Source: [packages/vue/src/nuxt.ts](../../packages/vue/src/nuxt.ts).

## Setup

```sh
npm install @umstack/vue @umstack/core
```

```ts
export default defineNuxtConfig({
  modules: ['@umstack/vue/nuxt'],
})
```

Now every component works without an import, with the prefix `Um`:

```vue
<script setup lang="ts">
const name = ref('')
const department = ref('cs')
const departments = [{ value: 'cs', label: 'Computer Science' }]
</script>

<template>
  <UmInput v-model="name" name="name" label="Name" />
  <UmSelect v-model:value="department" name="department" label="Department" :options="departments" />
  <UmButton type="submit">Save</UmButton>
</template>
```

`Input` uses `v-model`. `Select`, `Autocomplete` and `DatePicker` name the prop `value`, so they use `v-model:value`.

## What the module does

- Registers each component from its own subpath. Only the components a page uses reach the browser.
- Registers the composables of `@umstack/vue/hooks` and `@umstack/vue/toast`.
- Adds `@umstack/core/css` to the styles, and both packages to `build.transpile`.
- Leaves a component of your application alone when it has the same name.

### Composables that Nuxt already has

Nuxt has its own `useAnnouncer`, for example. The module does not replace it. When Nuxt already imports a name, ours gets the prefix `useUm`: `useUmAnnouncer`.

## Options

Set them under `umstack` in `nuxt.config.ts`.

| Option | Type | Default | Purpose |
| --- | --- | --- | --- |
| `prefix` | `string` | `'Um'` | Prefix of the component names. `''` gives `<Button>`. |
| `css` | `boolean` | `true` | Adds `@umstack/core/css`. |
| `composables` | `boolean` | `true` | Registers the composables. |
| `include` | `string[]` | all | Registers only these components, by name without the prefix. |
| `exclude` | `string[]` | `[]` | Leaves these components out. |

## Server rendering

The server sends complete fields, including the selected option of a `Select`, so a form works before the scripts load.
