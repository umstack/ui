# Workspace quality tools: Oxlint, knip and attw

Date: 2026-12-24

The owner asked for safe packages that help the repository, without ESLint and preferring tools written in Rust. The
workspace had no linter, no check for unused code and no check of what its published types look like to a user.

## Added

All three are root dev dependencies with exact versions. No published package gained a dependency.

| Package | Command | What it does here |
| --- | --- | --- |
| `oxlint` 1.98.0 | `pnpm lint` | Reports mistakes in TypeScript, JSX, Vue and Svelte scripts, and enforces import boundaries |
| `knip` 6.56.2 | `pnpm check:unused` | Reports files, exports and dependencies nothing uses |
| `@arethetypeswrong/cli` 0.18.6 | `pnpm check:published-types` | Packs every built package and checks that its types resolve for a user |

`pnpm check:dependencies` needs no new package: it runs pnpm's own `audit` and `audit signatures`.

The first three run in `.github/actions/verify`, so they gate pull requests, releases and nightlies. The audit has its own
workflow (`dependency-audit.yml`: weekly, by hand, and on lockfile changes), so a new advisory does not block unrelated work.

### Oxlint rules

The `correctness` category plus import cycles, `.only`/skipped tests and import boundaries. These boundaries were rules in
`AGENTS.md` that only a Claude hook checked, and only for React in Remix:

- `packages/core` imports no framework and no adapter.
- Adapters import no other `@umstack/*` package than core.
- Remix code never imports React or the `remix` meta-package.

Style rules are off. `.oxlintrc.json` gives the reason for each `correctness` rule that is off; they misread patterns this
library uses on purpose, such as copying a live `NodeList` before changing it.

## Defects found and fixed

1. **Vue users had no type checking.** `packages/vue/tsconfig.json` mapped `vue` to `./node_modules/vue/dist/vue.d.ts`, so the
   build wrote that path into 573 declaration imports. It does not exist in a user's project, so TypeScript turned every
   component into `any`, and `skipLibCheck` hid the error. Confirmed in a separate consumer project:
   `<Button variant="not-a-variant">` compiled before and is an error now. The mapping dates from the first commit, and the
   package builds and typechecks without it. Vue applications may now see type errors that were hidden.
2. **Remix types failed under `moduleResolution: node16` and `nodenext`.** 106 specifiers in `packages/remix/src/index.ts`
   had no `.js` extension. The published-types check failed on both defects before the fixes and passes after.
3. `@typescript/native` was unused in `packages/svelte` since `svelte-check` dropped `--tsgo`, and
   `packages/vue/src/media-query.ts` had an unused re-export. Both are removed.

## Safety evidence

Read from the npm registry and GitHub on 2026-12-24.

| | `oxlint` | `knip` | `@arethetypeswrong/cli` |
| --- | --- | --- | --- |
| Source | `oxc-project/oxc` | `webpro-nl/knip` | `arethetypeswrong/arethetypeswrong.github.io` |
| Publisher | GitHub Actions, trusted publishing | `webpro`, the author | GitHub Actions, trusted publishing |
| Licence | MIT | ISC | MIT |
| Weekly downloads | 61.6 million | 39.5 million | 1.8 million |
| Release age | 10 days | 8 days | 12 days |
| Provenance | Yes | **No** | Yes |
| Install scripts | None | None | None |
| Known advisories | None | None | None |

- The lockfile gains 128 entries. Many are prebuilt binaries for other platforms, which are not installed. None of the
  packages in a trial install had an install script; licences there are MIT, ISC, BSD-3-Clause, Apache-2.0 and BlueOak-1.0.0.
- `pnpm audit` is clean, and all 703 packages have valid registry signatures.
- knip has no provenance, so the registry cannot prove which commit built it. The exact version, the lockfile hash and its
  dev-only use limit that risk.
- Newer Oxlint (1.99.0) and knip (6.57.0, 6.58.0) releases were one to five days old and were left out.
- knip brings `jiti` and `yaml`, which are optional peers of Vite, so the lockfile keys of Vite changed. Vite's version did not.

## Rejected

| Candidate | Reason |
| --- | --- |
| `oxfmt` | See the open decision below |
| `oxlint-tsgolint` (type-aware rules) | A trial of ten rules gave about 1,300 reports. The ones in package code were sampled: redundant casts and Remix `handle.update()` calls that are not awaited on purpose, no bug |
| `publint` | No errors on any package. `check-package-exports.mjs`, attw and `pnpm rehearse:publish` cover most of it. Its unique check is the order of `exports` conditions. It suggested `sideEffects`, see below |
| `sherif`, `syncpack` | Only found the order of keys in `package.json` and one range style. `pnpm peers check` covers the peers |
| `stylelint` | Written in JavaScript with 19 direct dependencies. Lightning CSS, already installed with Vite, parsed all 69 core stylesheets without a warning |
| `@biomejs/biome` | A second linter and formatter next to Oxlint |
| `@vitest/coverage-v8` | No problem here that a coverage number would solve |

## Decisions for the owner

- **Formatter.** `oxfmt` 0.83.0 would change at least 634 of 893 TypeScript files under all eight settings tried. The closest is no
  semicolons, single quotes, trailing commas and a width of 120. A check that fails on 71% of the files is no use, and
  reformatting now would conflict with every open branch. Recommended: decide after those branches are merged.
- **`sideEffects`.** React, Vue, Solid, Angular and Remix do not declare it, so bundlers may keep unused components. Adding it
  changes what users ship and can drop CSS imports, so it needs its own change with a consumer build.

## Verification

- In a clean checkout: frozen strict-peer install, `pnpm lint`, `pnpm check:unused`, `pnpm peers check`, `pnpm build`,
  `pnpm check:published-types` and the publish rehearsal pass. Lint and knip also pass before the first build, as CI runs them.
- `pnpm typecheck`, all package tests, the script tests and `pnpm docs:components --check` pass.
- Files seeded with mistakes (React in Remix, Vue in core, an adapter importing another, `it.only`, a conditional hook, an
  invalid ARIA role) were all reported.
- The committed code of 12 other open branches passes `pnpm lint` with this configuration. knip was not tried on them.
- One build failed in the working folder because an incremental `pnpm remove` had lost the `tslib` folder. The lockfile was
  right, and `pnpm install --frozen-lockfile --force` restored it.

## Not verified

- The GitHub workflows did not run; only their commands ran locally, on macOS.
- Playwright was not run.
- Svelte and Vue types are not checked for `node16`, which cannot load `.svelte` and `.vue` files.
