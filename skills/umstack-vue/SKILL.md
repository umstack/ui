---
name: umstack-vue
description: This skill should be used when the user asks to "use @umstack/vue", "add umstack to Vue", "wire a Vue component", or fix v-model bindings, defineEmits events, named slots, or composables in a Vue 3 application using umstack. Prevents treating Vue components as custom elements or using React/Remix props.
---

# Consume umstack in Vue 3

Use `@umstack/vue` with Vue 3.5+ single-file components (`<script setup lang="ts">`). Every component renders native HTML with shared `@umstack/core` CSS — you do not need `@umstack/web` or Vue's `isCustomElement` compiler option unless you deliberately mix `um-*` tags.

## Establish the Vue setup

1. Inspect the consuming app's `package.json` and align `vue` with `@umstack/vue`'s declared `peerDependencies` range.
2. Call the umstack MCP `get_setup` with `framework: "vue"`, use `find_component` for need-based discovery or `list_components` for exact names, and call `get_component` with `framework: "vue"` to inspect each component's props, `defineModel` bindings, emits, and slots. Verify against installed `.d.ts` declarations if versions differ.
3. Import `@umstack/core/css` once in the app entry (for example `src/main.ts`). Read the companion `umstack-components` skill for shared CSS layers and themes.

## Follow `@umstack/vue` conventions

- **Two-way bindings (`v-model`):** Components declare their exact binding name with `defineModel` or explicit `update:*` emits. `Input` and `Checkbox` use `v-model` (`modelValue`); `Modal`, `Drawer`, and `AlertDialog` use `v-model:open`; `Calendar`, `DateInput`, and `MoneyField` emit `update:value` / `valueChange`; `Pagination` emits `update:page` / `pageChange`. Check the component's manifest before guessing a binding name.
- **ARIA props in Vue:** Many Vue components expose camelCase ARIA props (`ariaLabel`, `ariaLabelledby`, `ariaDescribedby`) or forward `aria-*` attributes. Prefer visible `label` props on form fields and `aria-label` on icon-only buttons.
- **Named slots:** Use Vue named slots where provided (such as `#spinner` on `Button`, `#start` / `#end` on `Input`, `#actions` on `Banner`, `#icon` on `FloatingAction`).
- **Forms and submit buttons:** `Button` defaults to `type="button"`. Inside a `<form>`, set `type="submit"` on the submit button.
- **Composables (`@umstack/vue/hooks`):** Reuse `useDisclosure`, `useCopy`, `useDebouncedValue`, `useHotkey`, `useInteractOutside`, `useElementSize`, `useAnnouncer`, `useMediaQuery`, `useReducedMotion`, and `useStoredPreference` from `@umstack/vue` or `@umstack/vue/hooks`.

Read [references/vue-patterns.md](references/vue-patterns.md) for a Vue `<script setup>` form, modal, and composable example.

## Verify

Run the MCP `check_code` tool with `framework: "vue"` on your templates, then run the host project's `vue-tsc` typecheck, build, and tests. If the app uses Oxlint, suggest `@umstack/oxlint-plugin`; it also reads templates.
