# Rust tooling migration (`oxc-parser`, `lightningcss`) and hot-path data structure upgrades

Date: 2026-12-26

## Context and scope

Following the theme-switch, playground, performance, and adapter-test work, two parallel worktree tracks were integrated onto `main` to adopt Rust-native tooling where supported and upgrade runtime data structures across hot paths:

1. **Rust libraries (`b24ab8b6`)**:
   - **`@umstack/cli` parser**: Replaced `@babel/parser` and `@babel/types` with Rust-native **`oxc-parser`** (`^0.162.0`) in `packages/cli/src/syntax.ts`, `packages/cli/src/migrations/input-default-value.ts`, `packages/cli/src/migrations/remix-component-props.ts`, `packages/cli/vite.config.ts`, and `packages/cli/package.json`. Uses `parseSync` (`sourceType: 'module'`, `preserveParens: true`, path-derived `lang`), `visitorKeys` traversal, and exact UTF-16 offset slicing (verified with Cyrillic/emoji fixtures, parenthesized arrow bodies, block directives, and `.ts` angle-bracket assertions). Added `.changeset/cli-oxc-parser.md`.
   - **`playground` CSS pipeline**: Switched `playground/vite.config.ts` from PostCSS to Rust **`lightningcss`** (`^1.33.0`) with `css: { transformer: 'lightningcss', lightningcss: { targets: {}, exclude: Features.DirSelector } }` and `build: { cssTarget: 'esnext', cssMinify: 'lightningcss' }`. Inspected emitted `playground/dist/assets/*.css` to verify all 26 `:dir(rtl)` selectors are preserved verbatim with 0 `:lang()` lowerings.
   - **Already Rust/Go and retained framework compilers**: The workspace already uses Rust `oxlint` and `vite@8` (`rolldown` + `oxc`), plus Go `tsgo` (`@typescript/native`) and required framework compilers (`vue-tsc`, `svelte-check`, `@angular/compiler-cli`). `packages/core` copies raw `src/css/*.css` directly and `playground/visual/vite.config.ts` intentionally keeps `cssMinify: false`.

2. **Effective data structures (`8f58448b`)**:
   - **`WeakMap` caches & DOM cleanup**: Added mutation-validated, GC-safe `WeakMap` folding caches in `packages/core/src/command-palette.ts` and `packages/core/src/autocomplete.ts` (validating `locale`, `label`/`textValue`, `description`, and `keywords` on every lookup so in-place owner mutations invalidate immediately). Switched `ChatMessageListController.known` to `Map<HTMLElement, string | null>` for single-lookup status checks and cleared `known`, `unseen`, and `messages` on `disconnect()`.
   - **`Set` & single-lookup `Map`**: Converted `event.composedPath()` to `Set<EventTarget>` once per pointer event in `interact-outside.ts`; hoisted pure `ReadonlySet<string>` constants in `file-viewer.ts` and `date-field.ts`; built per-sync `Set<string>` lookup tables in `tree-select.ts`, `phone-field.ts`, `money-field.ts`, and `autocomplete.ts`; eliminated `flatMap`/tuple-array allocations in `a11y.ts` and `tree-select.ts`; adopted single-lookup `Map.get()` in `dialog.ts`; and replaced per-call `.includes()` arrays with `Set` / direct checks across 8 `@umstack/web` elements.
   - **`TypedArray` (`Int32Array`, flat `Float64Array`)**: Replaced `2n + 1` nested `Float64Array`s in `packages/core/src/text-diff.ts` (`alignLines`) with two flat contiguous 1D `Float64Array` buffers, encoded `compareWords()` token IDs into `Int32Array`, and replaced boxed `new Array<number>` allocations in `playground/src/shell-search.ts` (`editDistance`) with reusable growable `Int32Array` scratch buffers.

3. **Recorded bundle sizes**:
   - Updated `scripts/bench/bundle-sizes.json` via `node scripts/bench/bundle-size.mjs --update` to reflect four small, intentional growths (+4 B to +12 B above tolerance) from the form-reset correctness fixes (`@umstack/vue/textarea`, `@umstack/svelte/textarea`, `@umstack/svelte/input`) and `transfer-list` hot-path optimization (`@umstack/remix/transfer-list`). All 663 entries pass `pnpm size`.

## Verification and limits

Verified on the combined `main` checkout:

- `pnpm install --offline` — passed in 299ms (`-@babel/parser`, `-@babel/types`, `+oxc-parser@0.162.0`, `+lightningcss@1.33.0`).
- `pnpm build` — passed (12/12 workspace packages built; 1,354 entry points and declaration files verified; `playground` Vite build 784ms).
- `pnpm size` — passed (all 663 entries within recorded limits).
- `pnpm typecheck` — passed across all 12 workspace projects (`tsc`, `vue-tsc`, `svelte-check --fail-on-warnings`: 0 errors, 0 warnings).
- `pnpm test` — passed across all 12 workspace projects (including 44/44 CLI tests under `oxc-parser`, 769 core tests, 897 web tests, and 129 playground tests).
- `pnpm lint` — passed (`oxlint`: 0 warnings, 0 errors).
- `pnpm check:direction` — passed (1,110 source files checked).
- `node --test scripts/tests/*.test.mjs` — passed (78/78 tests).

Limits: verification covered static analysis, bundle-size measurement, Node/CLI integration tests, deterministic work-count assertions, and jsdom tests. No live browser or Playwright E2E run was requested or executed.
