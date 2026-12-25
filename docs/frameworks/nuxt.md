# Nuxt 4 Auto-Import Module (`@umstack/vue/nuxt`)

Target versions reviewed on 2026-12-25: **Nuxt `4.7+`** (Nuxt 3 is EOL), **Vue `3.5+`**, **`@umstack/vue`**.
Module source: [packages/vue/src/nuxt.ts](../../packages/vue/src/nuxt.ts).
Runnable example: [examples/nuxt/](../../examples/nuxt/).

## 1. Enable the module in `nuxt.config.ts`

```ts
export default defineNuxtConfig({
  compatibilityDate: '2026-12-01',
  modules: ['@umstack/vue/nuxt'],
  umstack: {
    prefix: 'Um',      // <UmButton>, <UmInput>, <UmSelect> ... (pass '' for <Button>)
    css: true,         // adds '@umstack/core/css' to nuxt.options.css
    composables: true, // auto-imports useDisclosure, useCopy, useToast, etc.
  },
})
```

## 2. How it works

- Registers every exported `@umstack/vue` component automatically via Nuxt's `components:extend` hook, pointing each registration directly to its tree-shakeable subpath (`@umstack/vue/button`, `@umstack/vue/input`, etc.).
- Registers composables from `@umstack/vue/hooks` and `@umstack/vue/toast` via `imports:extend`.
- Adds `@umstack/vue` and `@umstack/core` to `build.transpile` and `@umstack/core/css` to `css`.
- Does not overwrite components already defined by your Nuxt app, and ships with zero extra runtime dependencies in `@umstack/vue`.

## 3. Options

| Option | Type | Default | Purpose |
| --- | --- | --- | --- |
| `prefix` | `string` | `'Um'` | Prefix added to auto-imported component names (`UmButton` / `um-button`). |
| `css` | `boolean` | `true` | Injects `@umstack/core/css` into `nuxt.options.css`. |
| `composables` | `boolean` | `true` | Auto-imports `@umstack/vue/hooks` and toast composables. |
| `include` | `string[]` | `undefined` | Restrict auto-imports to specific base component names. |
| `exclude` | `string[]` | `[]` | Skip specific base component names. |
