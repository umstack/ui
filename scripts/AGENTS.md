# Agent instructions for `scripts/`

Read [repository instructions](../AGENTS.md) first. These dependency-free Node ESM scripts validate workspace exports, generate per-component guides, and support release/nightly automation.

## Script map

- `workspace-packages.mjs`: shared discovery of `packages/*/package.json` manifests.
- `check-package-exports.mjs`: verifies every `exports`, `main`, `module`, `types`, `svelte`, and `bin` target exists as a file on disk (run at the end of `pnpm build`).
- `component-exports.ts`: text-only regex parser for adapter `src/index.ts` barrels (`export { ... }` and `export *`). Shared by `generate-component-guides.mjs` and `packages/mcp/scripts/generate-catalog.ts`.
- `generate-component-guides.mjs`: generates `docs/components/<slug>/AGENTS.md` for all seven frameworks from `component-examples/*.mjs` (`pnpm docs:components` / `--check`).
- `component-examples/{display,forms,navigation,overlays}.mjs` + `render.mjs`: canonical component example definitions and framework syntax rewriter.
- `check-release.mjs` and `prepare-nightly.mjs`: release-tag and nightly version tooling invoked by `.github/workflows/`.
- `publish-tarballs.mjs`: publishes packed tarballs in dependency order and skips versions already on the registry (used by both release workflows).
- `rehearse-publish.mjs`: `pnpm rehearse:publish`; publishes to and installs from a throwaway localhost Verdaccio registry. It must keep refusing other hosts.
- `bench/bundle-size.mjs`: `pnpm size` measures every public entry of core and the seven adapters from `dist/` and compares it with `bench/bundle-sizes.json`; `pnpm size:update` rebuilds and records. Entries come from each manifest's `exports`. `measure-bundles.mjs` bundles, `compare-sizes.mjs` holds the allowance and messages.
- `bench/perf.bench.tsx`: on-demand jsdom timings for core, Web and Remix (Vue and Svelte keep theirs in `packages/*/benchmarks/`). Not part of `pnpm test`; compare two revisions, not absolute times.
- `tests/*.test.mjs`: `node:test` suites covering these scripts and agent guidance.

## Traps

- **Text-only barrel parsing:** `component-exports.ts` runs without compiling or importing UI runtimes. Keep barrel exports in plain `export { Name } from './file.js'` or `export * from './file.js'` forms; non-standard re-export syntax breaks both guide generation and `@umstack/mcp`.
- **`render.mjs` Web attribute rule:** Canonical examples use JSX syntax (`prop={expr}`). `render.mjs` converts `{expr}` for Vue (`:prop`), Angular (`[prop]`), and numeric literals for Web, and throws on non-numeric `{expr}` in Web — provide a literal HTML attribute or `variants.web` instead.
- **Complete coverage gate:** Every public component exported by any adapter must appear in `component-examples/*.mjs`, and obsolete generated guides must be removed, or `pnpm docs:components --check` fails.
- **`bundle-sizes.json` is generated:** Never edit it by hand, and update it only from a fresh build. A Vite, Svelte or Angular upgrade can move many rows at once; record those in the upgrade commit.
- **No external runtime dependencies:** Keep scripts pure Node built-ins (Node `>=24.15.0`). `bench/` alone loads the bundler and framework compilers the workspace packages already install.

## Verification

```sh
node --test scripts/tests/*.test.mjs
pnpm docs:components --check
```

Copy `scripts/tests/component-guides.test.mjs` for new `node:test` suites.
