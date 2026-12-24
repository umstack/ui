# Close React adapter gaps and optimize render and bundle hot paths

Date: 2026-12-24

## Scope and decisions

This pass closes four behavioral/accessibility gaps in `@umstack/react` and removes repeated per-render work and whole-barrel core imports across the React adapter without modifying other adapters or `@umstack/core`.

### Part 1: Behavioral and accessibility fixes

1. **Tabs ID scoping (`packages/react/src/tabs.tsx`)**:
   - Previously `Tab` and `TabPanel` emitted unscoped `tab-${id}` and `panel-${id}` DOM IDs, colliding whenever multiple `<Tabs>` instances on a page shared tab keys.
   - `Tabs` now accepts an optional author-provided `id?: string` (forwarded to the root `<div>`) and falls back to `tabs-${useId()}` in `TabsContext`. `Tab` and `TabPanel` derive `${baseId}-tab-${encodeURIComponent(id)}` and `${baseId}-panel-${encodeURIComponent(id)}` (retaining `tab-*`/`panel-*` only when rendered standalone without `TabsContext`).
   - Other adapters: Web (`um-tabs.ts`) and Remix (`tabs.tsx`) already scope IDs per instance; Solid, Vue, Svelte, and Angular still hardcode `tab-*`/`panel-*`.

2. **Listbox and Menu keyboard navigation (`packages/react/src/collection.ts`, `listbox.tsx`, `menu.tsx`)**:
   - Previously `Listbox` and `Menu` rendered static containers with `tabIndex={0}` on every enabled item and only `clickOnActivationKey` (Enter/Space), lacking roving tabindex, Arrow/Home/End navigation, RTL horizontal navigation, loop control, typeahead, range/select-all, and menu close requests.
   - Added an internal `useCollection` / `useCollectionItem` binding backed by `@umstack/core`'s `CollectionController`, matching Web and Remix contracts in `docs/components/collections.md` (Listbox skips disabled options; Menu keeps disabled items focusable without activating; modified keys ignored; RTL horizontal arrows supported). Standalone `ListboxItem` and `MenuItem` outside a collection preserve `clickOnActivationKey`, and existing item `onClick` handlers continue to fire once on both click and keyboard activation.
   - Other adapters: Web and Remix already use `CollectionController`; Solid, Vue, Svelte, and Angular share the missing keyboard navigation gap.

3. **TableColumn sorting (`packages/react/src/table.tsx`)**:
   - Previously `TableColumn` exposed `sortable` and `sortDirection` with no sort callback, rendered non-interactive text inside `<th>`, and omitted `aria-sort="none"` when `sortable` was set without `sortDirection`.
   - Added `onSort?: (direction: 'asc' | 'desc') => void`, set `aria-sort` to `'ascending' | 'descending' | 'none'` (omitted for non-sortable headers without `sortDirection`), and rendered a real `<button type="button" className="table-sort-button">` inside `<th>` when `sortable` is true, toggling `'asc'` <-> `'desc'` (starting at `'asc'`).
   - Other adapters: Web and Remix already set `aria-sort="none"` on unsorted sortable columns, but none of the other six adapters expose a sort callback or header sort button yet; Solid, Vue, Svelte, and Angular also omit `aria-sort`.

4. **InputOTP first-cell `maxLength` (`packages/react/src/input-otp.tsx`)**:
   - Previously every cell had `maxLength={1}`, which can truncate browser `autocomplete="one-time-code"` autofill to one digit before `onChange` distributes it across cells.
   - Cell 0 now sets `maxLength={resolvedLength}` while cells `1..n-1` keep `maxLength={1}`. `handleInput` already validates `/^\d+$/`, distributes digits forward across cells, and bounds writes to `resolvedLength`, so cell 0's controlled resting value remains a single digit.
   - Other adapters: all six other adapters (`web`, `remix`, `solid`, `vue`, `svelte`, `angular`) currently set `maxLength`/`maxlength` to `1` on cell 0 (and Solid, Vue, Svelte, and Angular also reject multi-digit input with `/^\d$/`).

### Part 2: Performance and bundle improvements

Measured with an external Node + jsdom benchmark script (`flushSync`, median of 7 mounts and 15 updates per scenario) and `packages/react/dist` size/import inspection:

- **Stable contexts**: memoized `ButtonGroupContext`, `RadioGroupContext`, `AccordionContext`, and `TabsContext`. Eliminated 250 `toggle` listener rebinds across 5 parent re-renders of 50 `AccordionItem`s and dropped `1000 Buttons (stable children, ButtonGroup rerender)` update time from `31.24 ms` to `0.56 ms` (~56x faster).
- **Stable ref merging (`useMergedRef` in `packages/react/src/merge-refs.ts`)**: returns the internal `RefObject` directly when the consumer omits `ref` and memoizes `mergeRefs(internal, ref)` by `[internal, ref]`, eliminating 10 detach/reattach ref cycles across 5 `Input` re-renders (down to 0) across 17 components.
- **O(1) empty-body check (`packages/react/src/table.tsx`)**: replaced `Children.toArray(children).length > 0` (which cloned all 1,000 rows per render) with recursive `hasRenderableChildren`. `1000 TableRows (4000 cells)` dropped from `126.94 ms` to `48.10 ms` mount (-62%) and `58.07 ms` to `25.28 ms` update (-56%).
- **Effect dependency and listener churn fixes**: `Switch` stores `checked` in a ref so the form `reset` listener binds once instead of 250 rebinds across 5 toggles of 50 switches; `Input` only binds `observeFormReset` when controlled; `Checkbox`, `CopyButton`, `SearchInput`, `Select`, and `Toast` now declare explicit effect dependencies.
- **Avoid whole-`@umstack/core` barrel imports on lightweight subpaths**: added internal zero-allocation `packages/react/src/cls.ts` and switched `Button` to `@umstack/core/ripple`, reducing dist entries importing the full `@umstack/core` barrel (and its transitive `@internationalized/date` dependency) from 68 to 34. Hoisted static SVG/spinner JSX elements in `Button`, `Input`, `Accordion`, and `Checkbox`.
- **Rejected experiments**: duplicating shared JSX props across `<a>` and `<button>` in `Button` yielded no measurable update gain (`15.58 ms` vs `15.83 ms`, within noise) while growing `dist/button.js` by +407 B (`3854 B` vs `3447 B`), so it was reverted.

## Review changes before merging

- `CollectionController` removed the authored `selected` state when no `selectionMode` was set. It now shows it as display-only state in every adapter that uses the controller.
- Listbox and Menu kept calling the first render's callbacks when only a callback changed. They now read the latest props.
- `TableColumn` renders its sort button only when `onSort` is given, so a header button the application already provides is not nested in another one. Its styles moved from inline to `table.css`, with a visible direction arrow.

## Verification boundaries

- Unit and contract checks run in jsdom under React 19 `StrictMode`, plus full workspace build, package export checks, typecheck, docs generation check, script tests, and MCP tests.
- Real-device SMS/browser `one-time-code` autofill, visual layout, CSS focus rings, and assistive-technology announcements are **not verified** by jsdom tests and require manual/browser verification.
