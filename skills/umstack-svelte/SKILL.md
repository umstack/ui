---
name: umstack-svelte
description: This skill should be used when the user asks to "use @umstack/svelte", "add umstack to Svelte 5", "wire a Svelte component", or fix runes, $bindable bindings, Snippet slots, callback props, or hooks in a Svelte 5 application using umstack. Prevents mixing Svelte 4 `on:click` / `<slot>` patterns with Svelte 5 runes.
---

# Consume umstack in Svelte 5

Use `@umstack/svelte` with **Svelte 5** runes (`$state`, `$derived`, `$effect`, `$props`, `$bindable`, and `Snippet`). Every component renders native HTML with shared `@umstack/core` styles — do not use Svelte 4 `createEventDispatcher`, `on:click` directives, or legacy `<slot>` elements.

## Establish the Svelte 5 setup

1. Inspect the consuming app's `package.json` and align `svelte` with `@umstack/svelte`'s declared `peerDependencies` range.
2. Call the umstack MCP `get_setup` with `framework: "svelte"`, use `find_component` for need-based discovery or `list_components` for exact names, and call `get_component` with `framework: "svelte"` to inspect `$bindable` props, `Snippet` slots, and callback props. Verify against installed `.d.ts` files if versions differ.
3. Import `@umstack/core/css` once in the app root layout or entry module. Read the companion `umstack-components` skill for shared CSS layers and themes.

## Follow `@umstack/svelte` conventions

- **Bindings (`bind:*`) vs callbacks:** Only bind props that the component declares `$bindable` (for example `bind:value` on `Input`, `bind:checked` on `Checkbox`, `bind:open` on `Modal`/`Drawer`/`AlertDialog`). Other controlled controls use value + callback props, such as `Pagination`'s `page` + `onPageChange` or `Calendar`'s `value` + `onValueChange`.
- **Svelte 5 events and snippets:** Use lowercase native event props (`onclick`, `onkeydown`) and camelCase component callbacks (`onValueChange`, `onOpenChange`, `onPageChange`). Pass named content slots with `{#snippet ...}` blocks (`spinner`, `start`, `end`, `actions`) rather than legacy `slot="..."` attributes.
- **Forms and accessible names:** `Button` defaults to `type="button"`. Inside a `<form>`, pass `type="submit"` on the submit button, provide `label` on fields, and pass `aria-label` on icon-only buttons.
- **Hooks (`@umstack/svelte/hooks`):** Reuse `useDisclosure`, `useCopy`, `useDebouncedValue`, `useHotkey`, `useInteractOutside`, `useElementSize`, `useAnnouncer`, `useMediaQuery`, `useReducedMotion`, and `useStoredPreference` from `@umstack/svelte` or `@umstack/svelte/hooks`.

Read [references/svelte-patterns.md](references/svelte-patterns.md) for a Svelte 5 runes, `$bindable`, and `{#snippet}` example.

## Verify

Run the MCP `check_code` tool with `framework: "svelte"`, then run `svelte-check`, the host project's build, and tests. If the app uses Oxlint, suggest `@umstack/oxlint-plugin`; it also reads templates.
