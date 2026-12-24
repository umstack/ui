# Bring Vue and Svelte Tabs, Listbox, Menu, TableColumn, and InputOTP to parity with React

Date: 2026-12-24

## Scope and decisions

This change closes four behavioral and accessibility gaps in `@umstack/vue` and `@umstack/svelte` to match the contracts established in `@umstack/react` (`docs/decisions/2026-12-24-react-parity-and-performance.md`) without modifying `@umstack/core` or other adapters.

1. **Tabs ID scoping (`packages/vue/src/Tabs.vue`, `Tab.vue`, `TabPanel.vue`, `tabs-context.ts`; `packages/svelte/src/Tabs.svelte`, `Tab.svelte`, `TabPanel.svelte`, `tabs-context.ts`)**:
   - `Tabs` now accepts an optional `id?: string` (forwarded to the root `.tabs` element) and provides a per-instance base ID derived from `id ?? \`tabs-${generatedId}\`` using SSR-safe `useId()` (Vue 3.5) and `$props.id()` (Svelte 5).
   - `Tab` and `TabPanel` encode `tabId` with `encodeURIComponent` and derive `${baseId}-tab-${encoded}` / `${baseId}-panel-${encoded}` (falling back to `tab-${encoded}` / `panel-${encoded}` when rendered outside `Tabs`), keeping `aria-controls` and `aria-labelledby` paired without collisions across multiple `Tabs` on a page.

2. **Listbox and Menu collection behavior (`packages/vue/src/collection.ts`, `Listbox*.vue`, `Menu*.vue`; `packages/svelte/src/collection.svelte.ts`, `Listbox*.svelte`, `Menu*.svelte`)**:
   - Reused `@umstack/core`'s `CollectionController` with `focusin`/`focusout`, `keydown`, `click`, and `MutationObserver` on the collection root.
   - Exposed idiomatic bindings: `v-model:selected-keys` (`update:selectedKeys`), `selectionChange`, `action`, and Menu `close` in Vue; `bind:selectedKeys`, `onSelectionChange`, `onAction`, and Menu `onClose` in Svelte.
   - Tracked in-place reactive mutations by copying `selectedKeys`, `defaultSelectedKeys`, and `disabledKeys` iterables inside Vue `watchEffect(..., { flush: 'post' })` and Svelte `$effect`, and syncing child item changes via lifecycle hooks/effects plus `MutationObserver`.
   - Avoided stale callback captures by emitting through Vue's component instance and reading live Svelte 5 prop getters on every event.
   - Preserved authored `selected` styling when no `selectionMode` is set, kept standalone items outside collections activating via `clickOnActivationKey`, ensured item click handlers run once for both pointer and Enter/Space activation, and blocked activation/click on disabled items (including `disabledKeys`).
   - Associated `ListboxSection` and `MenuSection` titles via `aria-labelledby` with SSR-safe IDs.

3. **TableColumn sorting (`packages/vue/src/TableColumn.vue`; `packages/svelte/src/TableColumn.svelte`)**:
   - Added Vue `sort` emit and Svelte `onSort` callback (`'asc' | 'desc'`, starting at `'asc'` and toggling on click).
   - Rendered `<button type="button" class="table-sort-button">` only when `sortable` is set and a sort listener is attached (checked via live `getCurrentInstance()?.vnode.props` in Vue and `onSort` in Svelte), preventing nested buttons when an application renders its own header control.
   - Added `aria-sort` (`ascending`, `descending`, `none` for other sortable columns; absent otherwise). A column with a sort direction announces it even without `sortable`, as in React; Web and Remix were aligned with that rule.

4. **InputOTP first-cell `maxlength` (`packages/vue/src/InputOTP.vue`; `packages/svelte/src/InputOTP.svelte`)**:
   - Updated cell 0 to use `maxlength = resolvedLength` while cells `1..n-1` retain `maxlength = 1`, preventing browser `one-time-code` autofill from being truncated to a single character before distribution across cells. Existing multi-digit distribution, non-digit rejection, and single-fire `complete` behavior remain intact.

## Review changes before merging

- Every list item synchronized the whole collection when it mounted, updated or unmounted, so adding or re-rendering a list cost quadratic time (41 synchronizations in Vue and 83 in Svelte for 40 items). Items now call `invalidate()`, which leads to one synchronization after the flush.
- The Vue collection tests advance a fake clock after mounting, because Vue drops a bubbling event fired in the same millisecond in which its listener was attached.

## Verification boundaries

- Unit and contract tests run in Vitest + jsdom for both Vue 3.5 and Svelte 5, along with `pnpm build`, workspace `typecheck`, `core`/`vue`/`svelte`/`playground` test suites, `scripts/tests/*.test.mjs`, `pnpm docs:components --check`, and `@umstack/mcp` tests.
- Real-browser SMS/`one-time-code` autofill, visual sort indicator rendering from `table.css`, focus rings, and screen-reader announcements are **not verified** by jsdom tests.
