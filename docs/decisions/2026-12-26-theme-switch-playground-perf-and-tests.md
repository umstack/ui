# Playground theme switches, showcases, performance optimizations, and adapter test expansion

Date: 2026-12-26

## Context and scope

Four parallel tracks were executed on isolated worktrees and integrated onto `main`:

1. **Playground theme switches (`89168551`)**:
   - Added `toggleTheme()` in `playground/src/theme.ts` and a one-click topbar quick toggle (`#playground-theme-toggle`) in `playground/src/theme-switch.ts` and `playground/src/main.ts` with sun/moon SVGs, 44px touch target, EN/UK labels, reduced-motion support, and `subscribeTheme()` synchronization.
   - Kept the existing `<select id="playground-theme">` with its exact `'Theme'` / `'Тема'` accessible name intact so `e2e/playground-navigation.spec.ts` remains compatible.
   - Added a 3-way per-preview theme switch (`Inherit` / `Light` / `Dark`) in `playground/src/views/component-page.ts` using WAI-ARIA `radiogroup`/`radio` semantics with roving `tabindex`, LTR/RTL arrow navigation, module-level persistence across routes, status announcements, and scoped `data-theme` / `--um-background` / `--um-foreground` canvas overrides.

2. **Playground showcases and multi-framework demos (`0d6ba086`)**:
   - Added three composed interactive Web Component showcases: `settings-showcase` (`playground/src/settings-showcase.ts`), `dashboard-showcase` (`playground/src/dashboard-showcase.ts`), and `data-workbench` (`playground/src/workbench-showcase.ts`), registered in `playground/src/registry.ts` with Ukrainian prose in `playground/src/catalog-uk.ts` and cleanup callbacks.
   - Extended `CatalogKind` (`playground/src/catalog-example-data.ts`) with 10 foundational components (`button`, `input`, `select`, `switch`, `tabs`, `accordion`, `alert`, `badge`, `slider`, `progress`) across all five framework demo modules (React, Vue, Svelte, Solid, Angular — 50 new mounted demos) wired through `withCatalogPreview`.

3. **Core and playground performance optimizations (`dbb18760`)**:
   - Optimized `@umstack/core` hot paths without changing public APIs, event order, or mutable-input safety: scalar cache comparison and lazy text folding in `CommandPaletteState`/`CommandPaletteController`, single-pass ancestor deduplication and lazy row rebuilds in `TreeState`/`TreeController`, single-pass partitioning and allocation-free reorder checks in `TransferListState`/`TransferListController`, single selection recomputation and duplicate-visit removal in `CollectionState`/`CollectionTypeahead`, and ASCII fast-paths + upper-bound pruning in `text-diff.ts`.
   - Converted `playground/src/previews.ts` (including the new showcases and multi-framework wrappers) from eager static imports to memoized dynamic `import()` chunk loaders with monotonic load-token cancellation and `onMounted` notification wired in `playground/src/views/component-page.ts`.
   - Hoisted query normalization and token splitting out of the inner item loop in `playground/src/shell-search.ts`, pruned `editDistance()` by length delta, and collapsed repeated `registry.filter()` passes in `playground/src/views/home.ts` into a single `Map` pass.

4. **Adapter runtime and SSR tests with test-first bug fixes (`7bcba3d4`)**:
   - Added 58 new tests across 15 test files covering missing foundational components in Vue (`button`, `input`, `textarea`, `upload`, plus Node `vue/server-renderer` SSR), Svelte (`input`, `textarea`, `upload`, plus Node `svelte/server` SSR), Solid (`autocomplete`, `dialog`, `radio-group`), and Angular (`autocomplete`, `upload`, `date-picker`).
   - Fixed three real bugs exposed red-first by the new tests:
     - Vue `Input.vue` and `Textarea.vue`: capture initial value, re-sync DOM `.value` on rejected controlled updates via `nextTick`, and handle enclosing form `reset` events (honoring `defaultPrevented`).
     - Svelte `Input.svelte`, `Textarea.svelte`, and `Upload.svelte`: register `onMount`-cleaned enclosing form `reset` listeners to restore initial values and clear upload rejection errors.
     - Solid `radio.tsx`: synchronize `.checked` via `createEffect`/`onSettled` and `RadioGroupContext.syncAll()` so rejected controlled clicks restore the owner's selected radio without emitting Solid 2 `[UNCOMMITTED_INPUT_OVERWRITTEN]` diagnostics.

## Verification and limits

Verified on the combined `main` checkout:

- `pnpm build` — passed (12/13 workspace packages + `scripts/check-package-exports.mjs` verified all entry points and declarations).
- `pnpm size` — passed (all 663 bundle entries within recorded limits in `scripts/bench/bundle-sizes.json`).
- `pnpm --filter playground build` — passed (`tsc --noEmit`, `tsc -p visual`, `svelte-check --fail-on-warnings` with 0 errors/warnings, `vite build` in 894ms). Main playground entry chunk reduced from **1,422.96 kB (375.46 kB gzip)** to **1,144.09 kB (297.54 kB gzip)** (−278.87 kB raw / −77.92 kB gzip) even after adding the theme switches, 3 new showcases, and 50 new framework demos.
- `pnpm typecheck` — passed across all 12 workspace projects.
- `pnpm test` — passed across all 12 workspace projects (including 128/128 playground tests and all new core, Vue, Svelte, Solid, and Angular runtime/SSR tests).
- `pnpm lint` — passed (`oxlint`: 0 warnings, 0 errors across 2,034 files).
- `pnpm check:direction` — passed (1,110 source files checked).
- `node --test scripts/tests/*.test.mjs` — passed (78/78 tests).
- `pnpm check:unused` (`knip`) — reported 0 issues in tracked/task files (only 3 pre-existing untracked files under `packages/angular/.runtime-audit/` and `packages/angular/audit/` remained untouched).

Limits: verification used static checks, Node SSR renders, deterministic work-count assertions, and jsdom tests. No live browser, visual screenshot diff, or Playwright E2E suite was requested or executed; real browser layout, pointer hit-testing, and native top-layer behavior remain unverified by this run.
