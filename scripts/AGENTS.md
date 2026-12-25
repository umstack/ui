# Agent instructions for `scripts/`

Read [repository instructions](../AGENTS.md) first. These dependency-free Node ESM scripts validate workspace exports, generate per-component guides, and support release/nightly automation.

## Script map

- `workspace-packages.mjs`: shared discovery of `packages/*/package.json` manifests.
- `check-package-exports.mjs`: verifies every `exports`, `main`, `module`, `types`, `svelte`, and `bin` target exists as a file on disk (run at the end of `pnpm build`).
- `check-direction.mjs`: `pnpm check:direction`; fails on physical left/right rules in `packages/*/src` stylesheets and scripts that have no `rtl: <reason>` comment. CI runs it through `tests/check-direction.test.mjs`.
- `check-package-types.mjs`: `pnpm check:published-types`; packs every built package and runs `attw` on the tarball. `relevantProblems` lists the resolutions we do not support.
- `component-exports.ts`: text-only regex parser for adapter `src/index.ts` barrels (`export { ... }` and `export *`). Shared by `generate-component-guides.mjs` and `packages/mcp/scripts/generate-catalog.ts`.
- `generate-component-guides.mjs`: generates `docs/components/<slug>/AGENTS.md` for all seven frameworks from `component-examples/*.mjs` (`pnpm docs:components` / `--check`).
- `component-examples/{display,forms,navigation,overlays}.mjs` + `render.mjs`: canonical component example definitions and framework syntax rewriter.
- `component-examples/inventory.mjs`: the list of all examples and what every adapter exports. `component-examples/parity-cases.mjs` is a Vite plugin that turns the examples into test cases for the HTML parity suites.
- `html-parity.mjs`: `pnpm html-parity` runs those suites for all seven adapters and prints how many components match; `pnpm html-parity:update` records the shared HTML and the differences. See [HTML parity](../packages/core/test-support/AGENTS.md#html-parity).
- `mutate-core.mjs`: `pnpm test:mutate` changes one operator or literal of a `packages/core/src` file at a time and runs the tests that import the file. A change that no test notices "survived". On demand only; `--file <path>` picks the files. Read each survivor: some changes cannot alter the result, the others need a test.
- `api-diff.mjs`: lists added, removed and changed exports, props, types, commands and CSS tokens between two revisions. It parses files and never runs them. CI adds the report to each pull request run.
- `export-figma-tokens.mjs`: generates `docs/figma/` from the `--um-*` CSS (`pnpm tokens:figma` / `--check`). `theme-tokens.mjs` reads the CSS per mode; `figma-tokens.mjs` converts values to what Figma imports.
- `generate-phone-countries.mjs`: rewrites `packages/core/src/phone-countries.ts` from an unpacked `libphonenumber-js` package (`node scripts/generate-phone-countries.mjs <folder>`). Run it by hand to refresh numbering plans; the package is not a dependency.
- `check-release.mjs` and `prepare-nightly.mjs`: release-tag and nightly version tooling invoked by `.github/workflows/`.
- `version-packages.mjs`: `pnpm version:packages`; runs Changesets to turn the notes in `.changeset/` into one lockstep version, then writes the root changelog and the version mentions listed in `versionedFiles`.
- `release-notes.mjs`: renders changelog sections, and lists unreleased notes for `check-release.mjs`. `check-release.mjs` runs before `pnpm install` in CI, so this file must not import Changesets.
- `publish-tarballs.mjs`: publishes packed tarballs in dependency order and skips versions already on the registry (used by both release workflows). `--stage` uploads them for approval on npm instead of making them public.
- `rehearse-publish.mjs`: `pnpm rehearse:publish`; publishes to and installs from a throwaway localhost Verdaccio registry. It must keep refusing other hosts.
- `bench/bundle-size.mjs`: `pnpm size` measures every public entry of core and the seven adapters from `dist/` and compares it with `bench/bundle-sizes.json`; `pnpm size:update` rebuilds and records. Entries come from each manifest's `exports`. `measure-bundles.mjs` bundles, `compare-sizes.mjs` holds the allowance and messages.
- `bench/perf.bench.tsx`: on-demand jsdom timings for core, Web and Remix (Vue and Svelte keep theirs in `packages/*/benchmarks/`). Not part of `pnpm test`; compare two revisions, not absolute times.
- `tests/*.test.mjs`: `node:test` suites covering these scripts and agent guidance. `tests/support/fake-npm-registry.mjs` is a localhost npm with staging and trusted publishing; never let these tests reach a real registry or create provenance.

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
pnpm tokens:figma --check
```

Copy `scripts/tests/component-guides.test.mjs` for new `node:test` suites.
