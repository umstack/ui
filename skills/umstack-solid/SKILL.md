---
name: umstack-solid
description: This skill should be used when the user asks to "use @umstack/solid", "add umstack to Solid 2", "wire a Solid component", or fix Solid 2 JSX config, reactive props, hooks, controlled state, or events with umstack. Prevents mixing Solid 1 APIs (`solid-js/web`, `splitProps`) with Solid 2 (`@solidjs/web`, `omit`).
---

# Consume umstack in Solid 2

Use `@umstack/solid` with **Solid 2** (`solid-js` and `@solidjs/web` on matching `^2.x` releases). Do not apply Solid 1 conventions (`solid-js/web`, `jsxImportSource: "solid-js"`, or `splitProps`).

## Establish the Solid 2 setup

1. Inspect the consuming app's `package.json` and `tsconfig.json`. Keep `solid-js` and `@solidjs/web` aligned within `@umstack/solid`'s declared `peerDependencies` range.
2. Verify TypeScript sets `"jsx": "preserve"` and `"jsxImportSource": "@solidjs/web"`, and mount/hydrate via `@solidjs/web` rather than `solid-js/web`.
3. Call the umstack MCP `get_setup` with `framework: "solid"`, use `find_component` for need-based discovery or `list_components` for exact names, and call `get_component` with `framework: "solid"` for each requested component. If the installed `@umstack/solid` version differs from the MCP snapshot, verify against the installed `package.json` exports and `.d.ts` declarations.
4. Import `@umstack/core/css` once from the app's global style entry (or selective CSS subpaths). Read the companion `umstack-components` skill for shared CSS layers and theming.

## Keep props reactive and use Solid 2 APIs

- **Do not destructure props:** Keep `props.foo` access intact inside JSX expressions and getters so updates stay reactive.
- **Use `omit`, not `splitProps`:** When building a wrapper component around an umstack control, forward passthrough attributes with Solid 2's `omit` rather than Solid 1's `splitProps`.
- **Two-function effects and `onSettled`:** Solid 2 splits tracking from side effects in `createEffect(compute, effect)` and uses `onSettled` for post-render DOM setup with cleanup returns.
- **Event handlers:** Public DOM event props accept Solid's `JSX.EventHandlerUnion` (a function or `[handler, data]` tuple).
- **Controlled vs uncontrolled:** Pass a signal accessor call (`value={value()}`, `page={page()}`, `checked={checked()}`, `open={open()}`) together with its change callback (`onValueChange`, `onPageChange`, `onOpenChange`) for controlled state. Use `default*` props only when the component should own its state.

Read [references/solid-patterns.md](references/solid-patterns.md) for a Solid 2 composition and hook example.

## Use `@umstack/solid/hooks` with accessors

The shared hooks (`useDisclosure`, `useCopy`, `useDebouncedValue`, `useHotkey`, `useInteractOutside`, `useElementSize`, `useAnnouncer`, `useMediaQuery`, `useReducedMotion`, `useStoredPreference`, `useRowSelection`, `useRovingFocus`, `useFocusTrap`, `useScrollLock`, `useVisualViewport`, `useLongPress`, `useSwipe`, `useDrag`, `usePageDrop`, `usePasteImage`, `usePresence`) are exported from both `@umstack/solid` and `@umstack/solid/hooks`:

- Read state via returned accessors (`isOpen()`, `state()`, `debounced()`).
- Pass changing values as getter functions (`useDebouncedValue(() => query(), 300)`, `useCopy(() => snippet())`) rather than passing a one-time snapshot value.

## Verify

Run the MCP `check_code` tool with `framework: "solid"`, then the host application's typecheck, build, and tests. If the app uses Oxlint, suggest `@umstack/oxlint-plugin`. Remember Solid 2 batches signal writes: flush updates in unit tests before synchronous DOM assertions. Confirm controlled round-trips, form submission/reset, keyboard navigation, and accessible names.
