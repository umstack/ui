# Vue and Svelte performance, native HTML controls, and defect fixes

Date: 2026-12-24

## Scope and decision

Audit and improve `@umstack/vue` and `@umstack/svelte` only (no changes to `@umstack/core`, other adapters, `playground/`, `.github/`, or any `package.json`), focusing on:

1. **Test-first defect fixes** across both adapters: `Toast` countdown/pause/cleanup via core `ToastTimer` + `bindToastTimer`, positional `InputOTP` cells + multi-digit autofill + `name` form submission, generated `RadioGroup` names for native grouping, `Dropdown` menu keyboard navigation and non-tab-stop items, `NumberInput` `ArrowUp`/`ArrowDown` stepping, and `Slider` native form reset restoration.
2. **Native HTML adoption** preserving existing public contracts, accessibility, and the browser/framework baseline in [docs/framework-support.md](../framework-support.md): `<details name="...">` exclusive accordions in `Accordion`/`AccordionItem` (with capture `toggle` fallback for jsdom), `popover="manual"` top-layer + `role="region"` on `ToastRegion`, native `hidden` on Vue `TabPanel`, native `inert` on exiting `Toast` and dismissing `Alert`, uncontrolled `popover="auto"` + `popovertarget` fix in Vue `Dropdown`/`Popover` and Svelte `Dropdown`, and SSR-safe `$props.id()` replacing `crypto.randomUUID()` in Svelte `Dropdown`, `Autocomplete`, and `date-picker`.
3. **Measured performance improvements** in `Autocomplete`, `MultiAutocomplete`, `Checkbox`/`CheckboxGroup`, and `Tooltip`, keeping only changes with verified gains and reverting regressions.

### Deferred follow-up

Controlled `Dropdown` and `Popover` (`popover="manual"`) still do not dismiss on global `Escape` (when focus is outside the menu) or outside pointer presses because native light dismiss applies only to `popover="auto"`. A shared core dismissal helper is being added separately in parallel; Vue and Svelte controlled overlays should adopt it in a follow-up rather than duplicating adapter-local global listeners.

## Method and limits

Benchmarks live outside the normal test suites in:

- [packages/vue/benchmarks/measure.bench.ts](../../packages/vue/benchmarks/measure.bench.ts)
- [packages/svelte/benchmarks/measure.bench.ts](../../packages/svelte/benchmarks/measure.bench.ts)

Exact commands:

```sh
pnpm --filter @umstack/vue exec vitest run --config benchmarks/vitest.config.ts
pnpm --filter @umstack/svelte exec vitest run --config benchmarks/vitest.config.ts
```

500-instance mount/update numbers report the median of 3 measured runs after 1 warmup run in Vitest + jsdom (`fileParallelism: false`). Deterministic work counts spy on `String.prototype.toLowerCase`, `AutocompleteState.prototype.sync`, `HTMLInputElement.prototype.setCustomValidity`, `EventTarget.prototype.addEventListener`, and `MutationObserver`.

**Verification limits:** jsdom numbers are **not** browser numbers. jsdom has no layout engine, paint/composite pipeline, native top-layer popover stack, or native `<details name>` mutual exclusion. Wall-clock timings in jsdom reflect JS/framework/DOM-wrapper cost only and exhibit run-to-run jitter; deterministic work counts (event listener allocations, `toLowerCase` calls, `sync()` calls, `setCustomValidity` writes) are the primary signal. No E2E or browser automation was run.

## Review correction

The first version cached labels by array identity and length and read `items` through `toRaw`. Options
edited in place (`items[0].label = ...`) then kept stale results in Vue and Svelte, and a parent
re-render with an equal inline list cleared the active option. Labels are now a tracked `computed` /
`$derived`, `MultiAutocomplete` in Vue tracks its items once per change before using the raw list, and
the active position is applied again after the list changes.

An interleaved comparison on a busy machine (10,000 options, median of 5, jsdom) after the correction:

| Adapter | Version | Mount | 1st keystroke | 2nd keystroke |
| --- | --- | ---: | ---: | ---: |
| Vue | original | 365 ms | 96 ms | 10.3 ms |
| Vue | corrected | 367 ms | 106 ms | 1.2 ms |
| Svelte | original | 485 ms | 74 ms | 3.5 ms |
| Svelte | corrected | 368 ms | 63 ms | 1.0 ms |

So the lasting `Autocomplete` gain is on later keystrokes; mount and first keystroke are unchanged
within noise. The tables below were measured before this correction.

## Before / after measurements

### Runtime and work-count benchmarks (jsdom)

| Adapter | Scenario / Metric | Before | After | Change |
| --- | --- | ---: | ---: | --- |
| Vue | `Autocomplete` (1,000 options) mount listeners | 2,006 | 8 | -99.6% |
| Vue | `Autocomplete` (1,000 options) 2nd keystroke `toLowerCase` calls | 1,012 | 14 | -98.6% |
| Vue | `Autocomplete` (1,000 options) 2nd keystroke time | 1.15 ms | 0.48 ms | 2.4x faster |
| Vue | `Autocomplete` (1,000 options) `ArrowDown` time | 7.66 ms | 1.03 ms | 7.4x faster |
| Vue | `Autocomplete` (10,000 options) mount listeners | 20,006 | 8 | -99.96% |
| Vue | `Autocomplete` (10,000 options) 2nd keystroke `toLowerCase` calls | 10,012 | 34 | -99.7% |
| Vue | `Autocomplete` (10,000 options) 2nd keystroke time | 10.89 ms | 1.09 ms | 10.0x faster |
| Vue | `Autocomplete` (10,000 options) `ArrowDown` time | 26.85 ms | 3.85 ms | 7.0x faster |
| Vue | `MultiAutocomplete` (10,000 options) `state.sync()` per keystroke | 2 | 1 | -50% |
| Vue | `MultiAutocomplete` (10,000 options) keystroke time | 8.43 ms | 5.85 ms | 1.44x faster |
| Vue | `CheckboxGroup` (50 children) `setCustomValidity` writes on 1 toggle | 101 | 0 | -100% |
| Vue | `Accordion` (50 items, single mode) closes sibling / native `name` | broken / no | yes / yes | Fixed + native |
| Svelte | `Autocomplete` (1,000 options) 2nd keystroke `toLowerCase` calls | 1,010 | 13 | -98.7% |
| Svelte | `Autocomplete` (1,000 options) 2nd keystroke time | 1.35 ms | 0.72 ms | 1.9x faster |
| Svelte | `Autocomplete` (1,000 options) `ArrowDown` time | 4.63 ms | 1.00 ms | 4.6x faster |
| Svelte | `Autocomplete` (10,000 options) 2nd keystroke `toLowerCase` calls | 10,030 | 63 | -99.4% |
| Svelte | `Autocomplete` (10,000 options) 2nd keystroke time | 10.80 ms | 1.29 ms | 8.4x faster |
| Svelte | `Autocomplete` (10,000 options) `ArrowDown` time | 43.66 ms | 3.23 ms | 13.5x faster |
| Svelte | `MultiAutocomplete` (10,000 options) `state.sync()` per keystroke | 2 | 1 | -50% |
| Svelte | `MultiAutocomplete` (10,000 options) keystroke time | 12.03 ms | 8.46 ms | 1.42x faster |
| Svelte | `CheckboxGroup` (50 children) `setCustomValidity` writes on 1 toggle | 151 | 0 | -100% |
| Svelte | `CheckboxGroup` (50 children) toggle time | 5.15 ms | 4.46 ms | 13% faster |
| Svelte | `Tooltip` window `keydown` listeners when closed (per instance) | 1 (`<svelte:window>`) | 0 (attach on open) | -100% idle global listeners |
| Svelte | `RadioGroup` (50 items) shared generated `name` | no | yes | Fixed |
| Svelte | `Accordion` (50 items, single mode) native `<details name>` | no | yes | Native |

### Emitted bytes summary

| Artifact set | Before | After | Delta | Notes |
| --- | ---: | ---: | ---: | --- |
| `packages/vue/dist/*.js` (133 files) | 196,392 B | 203,962 B | +7,570 B (+3.9%) | Defect fixes (`Dropdown` keyboard, `InputOTP` positions/`name`/reset, `Toast` timer, `Slider` reset, `Accordion` exclusive mode) + `Autocomplete` lazy index & delegation |
| `packages/svelte/dist/*.svelte` (112 files) | 183,248 B | 195,137 B | +11,889 B (+6.5%) | Same defect fixes and native/performance additions |
| `packages/svelte/dist/*.js` (73 files) | 16,583 B | 16,583 B | 0 B | Unchanged |

### Measured and reverted / left alone

- **`Select.vue` and `Select.svelte` option `Set` + `computed`/`$derived` caching:** Tested memoizing `visibleOptions` and an `optionValues` `Set` per instance. On 500 `Select` instances (20 options each), Vue mount regressed from 131.5 ms to 484.42 ms and update from 41.29 ms to 87.77 ms; Svelte mount regressed from 191.65 ms to 201.45 ms due to allocating 500 `Set`s and extra reactive nodes. **Reverted.**
- **15 per-property `computed`/`$derived` nodes inside `Checkbox.vue` and `Checkbox.svelte`:** Splitting `Checkbox`'s 5 deriveds into 15 separate computeds regressed 50-checkbox toggle time (Vue: 3.48 ms -> 10.19 ms; Svelte: 5.15 ms -> 13.91 ms) because all 750 subscriptions were still dirtied whenever `group.snapshot` updated. **Reverted** to the lean 5-derived shape while keeping the DOM-write guards (`if (input.checked !== next)`, `lastValidity !== nextValidity`) that eliminate 101 (Vue) / 151 (Svelte) redundant `setCustomValidity` calls.
- **`Tabs` (`Tabs.vue` / `Tabs.svelte`) and `Button` (500 instances):** Neither `Tabs` adapter uses context (props are passed directly to `Tab`/`TabPanel`), and `Button` is already thin native markup; left alone.
- **Eager label indexing on `Autocomplete` mount:** Initially indexing all 10,000 labels eagerly in a `computed` slowed mount with an empty query (Vue 230 ms -> 352 ms; Svelte 289 ms -> 646 ms). Switched to lazy indexing on the first non-empty query.

## Verification

- `pnpm --filter @umstack/core build` — passed.
- `pnpm --filter @umstack/vue typecheck` — passed (0 errors).
- `pnpm --filter @umstack/svelte typecheck` — passed (0 errors, 0 warnings).
- `pnpm --filter @umstack/vue test` — passed (26 test files, 145 tests).
- `pnpm --filter @umstack/svelte test` — passed (26 test files, 130 tests).
- `pnpm --filter @umstack/vue build` and `pnpm --filter @umstack/svelte build` — passed.
- `pnpm docs:components --check` — passed (112 guides across 7 frameworks).
- `pnpm build` (root recursive build + `scripts/check-package-exports.mjs`) — passed.
- Grepped `e2e/` and `playground/src/` for selectors used by changed components (`.dropdown-item`, `.toast-region`, `.toast-progress`, `.input-otp-cell`, `.radio-group`, `.slider-value`, `.accordion-item`, `.autocomplete-item`, `.tab-panel`, `.tooltip-trigger`); all remain intact.
