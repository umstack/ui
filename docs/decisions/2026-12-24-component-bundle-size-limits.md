# Bundle size limit for each component

Date: 2026-12-24

## Decision

CI runs `pnpm size` after the build. It measures every public entry of `@umstack/core` and the seven
adapters and fails when one of them, compared with `scripts/bench/bundle-sizes.json`:

- grew by more than 5% or 150 B, whichever is larger;
- loads another component or stylesheet that it did not load before;
- has no recorded size, or has one but is no longer exported.

`pnpm size:update` is the only way to accept a change. It rebuilds first, because sizes recorded from
an old `dist/` would be wrong.

`scripts/bench/bundle-size.mjs` existed already and measured two buttons and `cls` without a limit.
It is rewritten rather than joined by a second tool. Its unminified and source-aliased numbers are
gone; compare two revisions with the diff of `bundle-sizes.json`.

## What a size means

- One entry is one subpath from the package manifest, such as `@umstack/react/button`, with all its
  exports. New subpaths are therefore measured without registering them anywhere.
- The published `dist/` is bundled with the installed Vite in production mode, minified, and
  compressed with Brotli. Svelte files are compiled and Angular's partial output is linked first, as
  a consumer's build does.
- Peer dependencies (the frameworks) are left out. Everything else counts, including the shared
  core code and `@internationalized/date`.
- Stylesheets are measured on their own rows under `@umstack/core`. A component row only lists the
  stylesheets it loads, so a CSS change is reported once and not in eight packages.
- The `.` row of a package is the cost of `import '@umstack/react'` when nothing from it is used, that
  is, the code a bundler cannot remove. It does not list stylesheets, because every new component
  adds one.

## Reasoning and boundaries

- Brotli was chosen over gzip because Node builds ship different zlib versions (1.2.12 in Homebrew's
  Node, 1.4 in the official one). The allowance absorbs small compressor differences that remain.
- The allowance is measured from the recorded size, so many small increases still add up to a failure.
- A new component fails instead of being added silently. Otherwise it would have no limit until
  someone noticed. Branches that add components get conflicts or missing rows in `bundle-sizes.json`;
  running the update command after the merge resolves both.
- A size drop never fails. It is printed so the smaller number can be recorded.
- Upgrading Vite, Svelte or Angular can move many rows. Record them in the upgrade commit.
- The number is what one component adds to an application that uses nothing else from umstack. Two
  components that share code cost less together than the sum of their rows.

## First measurement

535 entries. Sizes are compressed bytes.

- The date components are the heaviest in every adapter: DateInput 12.1 to 13.8 kB, Calendar 11.2 to
  12.3 kB, Remix DatePicker 15.5 kB and Web DatePicker 13.8 kB. MultiAutocomplete follows with 6.3 to
  8.1 kB. The median adapter component is about 0.7 to 1.3 kB.
- About 8 kB of each heavy date component is `@internationalized/date`. Without it React Calendar is
  3.1 kB, React DateInput 4.8 kB and Remix DatePicker 7.2 kB.
- All shared CSS together is 27.5 kB. No single stylesheet is above 2.3 kB.
- Importing one component by subpath loads only what it is built from, for example User loads Avatar
  and the Remix DatePicker loads Calendar and DateInput. Popover and Dropdown load Button in React and
  Vue only.
- Importing from the package root is not free. Unused code that stays is about 1 kB in React, Vue,
  Solid and Remix, 5.3 kB in Svelte and 9.8 kB in Angular. In a separate probe, importing only Button
  from the root of the six framework adapters also loaded all 64 component stylesheets. The adapters
  do not declare `sideEffects`, so a bundler has to keep them. The root of `@umstack/web` registers
  every element by design and costs 64.9 kB.

Nothing was optimized here.

## Verification

- `pnpm size` on Node 26.15.1 and 24.15.0 gave identical output, and `pnpm size:update` after a full
  rebuild wrote an identical file. One run takes about 40 s on a busy 20-core Mac.
- A temporary 600-character string in React Kbd and a Divider export in React Badge failed the check:
  `@umstack/react/kbd grew: 468 B -> 914 B (+446 B, +95.3%), limit 618 B` and
  `@umstack/react/badge now also loads css/divider, divider`. Both were reverted.
- `scripts/tests/bundle-size.test.mjs` covers the limit, the messages and measuring a small fixture
  package.
- Angular is linked and bundled with Vite, not with the Angular CLI, whose extra optimizer passes can
  give smaller applications. The numbers are for comparing revisions.
- Not checked: a run on Linux or in GitHub Actions. All sizes were recorded on macOS arm64.
