# Core, Web, and Remix performance and native HTML/CSS review

Date: 2026-12-24

## Scope and decision

Audit and optimize `@umstack/core`, `@umstack/web`, and `@umstack/remix` for runtime speed, DOM churn, listener/observer overhead, CSS barrel leakage, and native HTML/CSS adoption without changing any public core export signatures or touching other adapters, `playground/`, `.github/`, `package.json`, `packages/core/src/css/input.css`, `packages/core/src/toast-timer.ts`, or `packages/remix/src/{popover,dropdown,toast}.tsx`.

Only changes with a measured improvement or verified bug/native fix were kept. Hoisting Remix `Input` and `Textarea` `mix` arrays to component setup closures showed no measured speedup in jsdom (`37.78 ms -> 40.76 ms` mount, `30.48 ms -> 36.79 ms` update for 500 instances) and was reverted.

## Method and limits

All measurements were collected with repeatable scripts outside the regular test suite:

```sh
pnpm --filter @umstack/remix exec vitest run --config ../../scripts/bench/vitest.config.ts
node scripts/bench/bundle-size.mjs
```

- **Runtime benchmark (`scripts/bench/perf.bench.tsx`):** Runs in Vitest + jsdom (`jsdom@31.3.0`) with deterministic work counters (DOM nodes created, node identity survival, `MutationObserver` counts and records, `document.addEventListener` counts, forced layout read-after-write transitions) alongside median elapsed milliseconds across repeated runs after warmup.
- **Bundle benchmark (`scripts/bench/bundle-size.mjs`):** Measures emitted `dist/` bytes and runs programmatic Vite builds (`minify: false`) of single-component entries against both built `dist/` and source-aliased `@umstack/core` (matching monorepo dev/Vitest resolution).
- **Limits:** jsdom timings are **not** real browser timings. jsdom does not run CSS layout, paint, compositing, GPU animations, native Popover top-layer promotion, CSS Anchor Positioning, `:user-invalid` interaction heuristics, `details[name]` browser mutual exclusion, or native IME composition. Deterministic structural counts (DOM nodes created, listeners, observers, attribute mutations, read-after-write transitions, and CSS bundle bytes) transfer directly; real frame latency and visual behavior require browser profiling.

## Before / after results

| Metric | Before | After | Change |
| --- | --- | --- | --- |
| `um-input` 5 attr changes (nodes created / input survived) | 56 / `false` | 2 / `true` | -96% nodes; input survives |
| `um-number-input` 5 attr changes (nodes / input survived) | 70 / `false` | 2 / `true` | -97% nodes; input survives |
| `um-search-input` 5 attr changes (nodes / input survived) | 66 / `false` | 2 / `true` | -97% nodes; input survives |
| `um-textarea` 4 attr changes incl. label/placement (nodes / survived) | 22 / `false` | 2 / `true` | -91% nodes; textarea & draft survive |
| `um-progress` 50 value ticks (nodes / progress survived) | 350 / `false` | 0 / `true` | -100% nodes; progress survives |
| `um-progress-circle` 50 value ticks (nodes / progress survived) | 300 / `false` | 0 / `true` | -100% nodes; progress survives |
| `um-spinner` 4 attr changes (nodes / root survived) | 8 / `false` | 0 / `true` | -100% nodes; root survives |
| `um-kbd` 4 attr changes (nodes / survived / nested `<span>`) | 14 / `false` / 5 | 1 / `true` / 1 | -93% nodes; fixes nested-span bug |
| `um-breadcrumb-item` 4 attr changes (nodes / `<li>` survived) | 18 / `false` | 0 / `true` | -100% nodes; `<li>` survives |
| `observeInteractOutside` × 500 (document listeners) | 1,500 | 3 | -99.8% listeners |
| `bindHotkey` × 500 (document listeners) | 500 | 1 | -99.8% listeners |
| `um-tooltip` 20 attr changes (`MutationObserver` recreations) | 20 | 0 | -100% observer churn |
| Remix `Tooltip` 10 content updates (`MutationObserver` recreations) | 10 | 0 | -100% observer churn |
| `um-listbox` 500 items mount (`MutationObserver`s / ms) | 1,001 / 85.49 ms | 1 / 70.08 ms | -99.9% observers / 1.2× faster |
| `um-input` × 500 mount / update `error-message` (ms) | 117.39 / 129.35 | 69.82 / 31.90 | 1.7× / 4.1× faster |
| `um-progress` × 500 update `value` (ms) | 21.04 | 0.63 | 33.4× faster |
| Core `AutocompleteState` 3 keystrokes (1k / 10k items, ms) | 1.29 / 12.11 | 0.38 / 2.81 | 3.4× / 4.3× faster |
| Core `AutocompleteController` 10× ArrowDown (10k items, ms) | 7.67 | 3.44 | 2.2× faster |
| Core `CollectionController` 10× ArrowDown (1k items: ms / muts) | 61.41 ms / 3,002 | 3.57 ms / 2 | 17.2× faster / -99.9% muts |
| Core `CollectionController` 10× ArrowDown (10k items: ms / muts) | 613.31 ms / 30,002 | 1.12 ms / 2 | 548× faster / -99.99% muts |
| Web `um-autocomplete` 5 keystrokes (1k items, ms) | 4.15 | 1.61 | 2.6× faster |
| Remix `Autocomplete` 5 keystrokes (1k items, ms) | 6.55 | 2.15 | 3.0× faster |
| Core `CalendarState` 12 month pages (ms) | 2.86 | 1.79 | 1.6× faster |
| Web `um-calendar` 12 month pages (ms / day button survived) | 13.30 / `false` | 9.65 / `true` | 1.4× faster; day buttons survive |
| Remix `Calendar` 12 month pages (ms) | 12.76 | 11.47 | 1.1× faster (1 delegated click listener) |
| Web `um-table` 500×5 mount / 20× toggle `striped`+`compact` (ms) | 134.47 / 15.83 | 72.70 / 0.19 | 1.85× / 83× faster |
| Web `um-tabs` forced read-after-write on tab click | 3 | 0 | Eliminated reflow interleaving |
| Remix `Tabs` forced read-after-write on tab click | 7 | 0 | Eliminated reflow interleaving |
| Single-component CSS: Remix `Button` (source-aliased core) | 304,455 B | 14,187 B | -95.3% (-290 kB) |
| Single-component CSS: Core `cls` only (source-aliased core) | 304,455 B | 0 B | -100% (-304 kB) |

Note on `dist/` JS size: in-place patching adds small state fields to Web custom elements (`packages/web/dist` total JS `290.6 kB -> 306.2 kB`; `packages/core/dist/index.js` `81.8 kB -> 90.2 kB`), while built single-component CSS (`14,187 B` for button) is unchanged and source-aliased CSS drops by 290–304 kB.

## Key changes by package

### `@umstack/core`
- **`src/index.ts`:** Removed 66 CSS side-effect imports that were only used to build a temporary `dist/index.css` immediately overwritten by `cp src/css/*.css dist/`. Components already import their own `@umstack/core/css/<component>` subpaths, and `@umstack/core/css` remains intact.
- **`src/collection.ts`:** Added O(1) focus painting (`paintFocus` on `focusIn`), O(delta) selection painting (`paintSelection`), O(1) key-index lookup for Arrow/Home/End navigation without `.textContent` reads, diff-before-write DOM updates, and an ASCII fast-path in `CollectionTypeahead`.
- **`src/autocomplete.ts` & `src/autocomplete-controller.ts`:** Skipped redundant 10k-item deduplication/cache/`CollectionState` rebuilds during internal state changes and unchanged-items `sync()`, added ASCII fast-path in `normalizeSearchText`, avoided allocating `AutocompleteRow` arrays when computing virtualized scroll offsets on ArrowDown, made `getComputedStyle(root)` lazy for horizontal/RTL arrows only, and skipped `querySelectorAll` in `paint()` when closed or without `activeKey`.
- **`src/calendar.ts`:** Reused a bounded per-instance `(locale, calendar)` formatter bundle (`Intl.NumberFormat` and `DateFormatter`s) across month pages.
- **`src/interact-outside.ts` & `src/hotkey.ts`:** Replaced per-instance global listeners with reference-counted `WeakMap` registries (3 capture pointer listeners per `Document`, 1 `keydown` listener per `EventTarget`), tearing down cleanly when the last registration is disposed.
- **`src/a11y.ts`:** Added an early exit in `syncAriaAttributes` when neither host attributes nor prior forwarded state exist, and drained self-induced records with `observer.takeRecords()` in `describeTooltipTrigger`.

### `@umstack/web`
- **In-place patching instead of subtree rebuilds:** Converted `um-input`, `um-number-input`, `um-search-input`, `um-textarea`, `um-progress`, `um-progress-circle`, `um-spinner`, `um-kbd`, and `um-breadcrumbs` (`UmBreadcrumbItem`) to create their semantic controls once and patch attributes/slots in place, preserving focus, selection, IME composition, form-reset defaults, and reconnect cleanup.
- **Test-first bug fixes discovered during audit:**
  - `packages/web/src/elements/um-kbd.ts:87-98`: Rebuilding `<kbd>` on attribute changes previously wrapped the existing `<span>` inside another `<span>` on every update (`<span><span><span>K</span></span></span>`). Fixed by keeping one content `<span>` and reconciling only `<abbr class="kbd-abbr">` nodes.
  - `packages/web/src/elements/um-textarea.ts:41-47,150,182`: `_patch()` previously overwrote `textarea.value` with the `value` attribute on unrelated attribute updates (such as `error-message` or `rows`), and changing `label`/`label-placement` destroyed `<textarea>`. Fixed by patching in place and only updating `textarea.value` when the `value` attribute itself changes.
- **Observer, listener, and mount optimizations:**
  - `collection.ts`: Appended the collection wrapper before moving child items and delegated child-item content adoption to the parent collection's single subtree `MutationObserver`, reducing 1,001 observers to 1 on a 500-item `<um-listbox>` and avoiding O(N²) mount-time syncs.
  - `um-calendar.ts`: Replaced 42 per-cell click listeners with 1 delegated click listener and reused month grid cells/buttons across month pages.
  - `um-tooltip.ts`: Retained `describeTooltipTrigger` across non-`is-disabled` attribute updates.
  - `um-tabs.ts`: Batched all `offset*` reads before `style.*` writes in `_updateCursor()` and returned early for non-navigation keys in `_handleKeyDown()`.
  - `um-table.ts` & `um-button.ts`: Passed cached inner control references to `syncAriaAttributes`, avoided `Array.from` + `replaceChildren` on 500-row table mounts, and avoided repeated `closest('um-button-group')` lookups.

### `@umstack/remix`
- **`tabs.tsx`:** Batched `offset*` reads before `style.*` writes, avoided redundant `handle.update()` on uncontrolled selection, and early-exited `keydown` for non-navigation keys.
- **`tooltip.tsx`:** Reused `describeTooltipTrigger` across content re-renders unless `(triggerEl, isDisabled)` changed.
- **`calendar.tsx`:** Delegated day cell clicks to one `.calendar-months` handler and gated `getComputedStyle` behind navigation keys.
- **`autocomplete.tsx`:** Built one `Set(selectedKeys)` per render instead of calling `selectedKeys.includes(...)` three times per row.
- **`accordion.tsx`:** Adopted native `details[name]` in uncontrolled single mode, cached `selectedSet` for O(1) item checks, and early-exited `keydown` for non-navigation keys.

### Native HTML & CSS adoption
See [docs/components/native-html.md](../components/native-html.md) for the complete 2026-12-24 inventory:
- **Adopted:** native `details[name]` for uncontrolled single-selection `Accordion` (Web & Remix); `:user-invalid` styling added to `switch.css`, `search-input.css`, and `date-picker.css`.
- **Left alone with rationale:** `dialog[closedby]`, `popover="hint"`, `ElementInternals` (light-DOM native controls already participate directly in forms), `inert` on disabled form groups, `NumberInput` `type="text" inputmode="decimal"`, `Switch` `role="switch"`, `ScrollShadow` JS vs `scroll-timeline`, and omitting `content-visibility: auto` on collection, table and timeline rows.

## Review changes before merging

- `AutocompleteState.sync()` skipped updates when the same array was edited in place. It now compares item identity, value and disabled state, so reactive owners (Vue, Svelte) keep working.
- One throwing `bindHotkey` or `observeInteractOutside` listener stopped the others that share the registry. Errors now go to `reportError` and the rest still run.
- `content-visibility: auto` on Listbox and Menu rows was removed: unmeasured, and it can change the width of a content-sized popup.
- Empty presentation attributes on Web fields are treated as unset again.

## Opportunities requiring a real browser

- Verify `details[name]` native exclusive disclosure (including browser Find-in-Page auto-expand and `::details-content` animation) across Chromium, WebKit, and Gecko.
- Verify `:user-invalid` visual timing on Switch, SearchInput, and DatePicker after blur/submit/reset.
- Verify real IME composition (Japanese/Chinese/Korean) survives live `error-message`/`placeholder`/`label-placement` changes on `<um-input>`, `<um-search-input>`, and `<um-textarea>`.
- Measure whether moving `um-tabs` / Remix `Tabs` cursor positioning from `left`/`top`/`width`/`height` to CSS `transform` (`translate3d` + `scale`) or CSS Anchor Positioning eliminates paint/layout cost in real browsers without breaking existing transitions.
- Evaluate CSS `animation-timeline: scroll()` for `ScrollShadow` once cross-browser Baseline support matures.

## Verification

- `pnpm build` (all 11 workspace packages + `scripts/check-package-exports.mjs`: 1,053 entry points verified): **passed**.
- `pnpm typecheck` (all 11 workspace packages including `tsc`, `vue-tsc`, `svelte-check`, and `playground`): **passed**.
- `pnpm test` (all 11 workspace packages: `core`, `web`, `remix`, `react`, `vue`, `svelte`, `solid`, `angular`, `cli`, `mcp`, `playground`): **passed**.
- `node --test scripts/tests/*.test.mjs` (21 tests): **passed**.
- `pnpm docs:components --check` (112 guides across 7 frameworks): **passed**.
- `e2e/` selector grep: verified existing E2E selectors for changed components remain intact; E2E/browser automation was not executed per task instructions.
