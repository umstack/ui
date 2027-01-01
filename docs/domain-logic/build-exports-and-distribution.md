# Build, Exports, CI & Distribution

> **Back to atlas:** [README.md](README.md) · **Scope:** Root workspace, `scripts/`,
> `packages/{cli,mcp}/`, `skills/`, `playground/`, `.github/` · **Verified at HEAD:** `d2494ac`
> (`2026-12-22`)

## Workspace Topology & Compiler Toolchain

- **Package manager & runtime:** `pnpm@12.30.1`, `engines.node >= 24.15.0`
  (`package.json:8,22-24`), workspace globs `packages/*` + `playground`
  (`pnpm-workspace.yaml:1-3`). No `minimumReleaseAgeExclude` entries: every locked release
  passed pnpm's default release-age check.
- **Dual TypeScript toolchain
  ([2026-12-23-dependency-refresh.md](../decisions/2026-12-23-dependency-refresh.md)):**
  - `tsc` (TypeScript 7, installed as `@typescript/native`) runs fast typechecking and declaration emit across
    `core`, `web`, `remix`, `react`, `solid`, `angular`, `cli`, `mcp`, and `playground`.
  - `typescript` stays aliased to `npm:@typescript/typescript6@^6.0.2` because
    `@angular/compiler-cli@22.3.4` (`>=6.0 <6.1`) and `@sveltejs/package@3.0.3` (`^6.0.0`)
    reject TS 7.
  - Framework compilers stay intact: `vue-tsc` (Vue), `svelte-check --fail-on-warnings` +
    `svelte-package` (Svelte), `ngc -p tsconfig.build.json` partial mode + Vite (Angular).
- **Build ordering & shared checkout constraint:**
  - `pnpm typecheck` (`package.json:14`) builds `@umstack/core` first so generated `dist/`
    exports and `.d.ts` files exist for adapters.
  - `@umstack/angular` tests import compiled `dist/` (`packages/angular/AGENTS.md:42`); rebuild
    Angular before testing it.
  - Avoid concurrent `@umstack/core` builds in a shared checkout (`packages/core/dist/`
    collisions). In linked worktrees sharing symlinked `node_modules`, call
    `node_modules/.bin/<tool>` directly instead of `pnpm`.

## Per-Package Build & Typecheck Matrix

| Package | Build Pipeline | Typecheck Command | Declaration Output |
| --- | --- | --- | --- |
| `@umstack/core` | `vite build && tsc -p tsconfig.build.json --emitDeclarationOnly && cp src/css/*.css dist/` (`packages/core/package.json:98`) | `tsc --noEmit` | `tsc` + `vite-plugin-dts` |
| `@umstack/web`, `@umstack/remix` | `vite build && tsc -p tsconfig.build.json --emitDeclarationOnly` | `tsc --noEmit` | `tsc` |
| `@umstack/react`, `@umstack/solid` | `tsc --noEmit && vite build` | `tsc --noEmit` (Solid also checks `tsconfig.test.json`) | `vite-plugin-dts` |
| `@umstack/vue` | `vue-tsc --noEmit && vite build` | `vue-tsc --noEmit -p tsconfig.test.json` | `vite-plugin-dts` |
| `@umstack/svelte` | `svelte-package -i src -o dist` (`packages/svelte/package.json:295`) | `svelte-check --tsconfig ./tsconfig.test.json --fail-on-warnings` | `svelte-package` |
| `@umstack/angular` | `ngc -p tsconfig.build.json && vite build && node scripts/copy-compiled-types.mjs` (`packages/angular/package.json:276`) | `tsc --noEmit` | `ngc` partial `.d.ts` copied from `.angular-build/` |
| `@umstack/cli` | `vite build && tsc --emitDeclarationOnly` (`packages/cli/package.json:14`) | `tsc --noEmit` | `tsc` |
| `@umstack/mcp` | `vite build && tsc --emitDeclarationOnly && node --experimental-strip-types scripts/generate-catalog.ts` (`packages/mcp/package.json:24`) | `tsc -p tsconfig.check.json --noEmit` | `tsc` + consumer `NodeNext` check in `test` |
| `@umstack/oxlint-plugin` | `vite build && tsc --emitDeclarationOnly` (`packages/oxlint-plugin/package.json`) | `tsc --emitDeclarationOnly && tsc -p tsconfig.check.json` | `tsc` |
| `@umstack/icons` | `vite build && tsc -p tsconfig.build.json --emitDeclarationOnly` (`packages/icons/package.json`) | `tsc --noEmit` | `tsc` |
| `playground` | `pnpm typecheck && vite build` (`playground/package.json:7`) | `tsc --noEmit && svelte-check --tsconfig ./tsconfig.json --fail-on-warnings` | None (app bundle) |

## Export, Guide & Release Verification Gates

| Script / Action | Code Anchor | Contract Enforced |
| --- | --- | --- |
| `scripts/workspace-packages.mjs` | `scripts/workspace-packages.mjs:4-18` | Shared package discovery across `packages/*`; skips non-package dirs, throws on malformed `package.json`. |
| `scripts/check-package-exports.mjs` | `scripts/check-package-exports.mjs:6-24` | Runs at end of `pnpm build` (`package.json:10`). Verifies every `./`-prefixed `exports` target and every unprefixed `main`, `module`, `types`, `svelte`, `bin` path resolves to an existing **file** on disk (**1178 entry targets** across the 11 public packages; [2026-12-02-verify-package-entry-files.md](../decisions/2026-12-02-verify-package-entry-files.md)). |
| `scripts/generate-component-guides.mjs` + `scripts/component-exports.ts` | `scripts/generate-component-guides.mjs:19-120`, `scripts/component-exports.ts:34-54` | Parses all 7 adapter `src/index.ts` barrels as plain text (supporting wildcard barrels), checks 100% coverage against `scripts/component-examples/*.mjs`, and verifies that one `docs/components/<slug>/AGENTS.md` per component (121 on disk) matches generated output (`pnpm docs:components --check`). |
| `scripts/bench/bundle-size.mjs` | `scripts/bench/measure-bundles.mjs`, `scripts/bench/compare-sizes.mjs` | `pnpm size`: every public entry of core and the 7 adapters, bundled as a consumer would, must stay within 5% or 150 B (whichever is larger) of `scripts/bench/bundle-sizes.json` and load no new component or stylesheet ([2026-12-24-component-bundle-size-limits.md](../decisions/2026-12-24-component-bundle-size-limits.md)). |
| `scripts/check-release.mjs` | `scripts/check-release.mjs:9-26` | Validates `vMAJOR.MINOR.PATCH[-prerelease]` tag (rejects build metadata / leading zeros), requires all **11** non-private packages to share that exact version (lockstep versioning), and outputs `dist-tag` (`latest` for stable, `next` for prerelease). Also requires a `CHANGELOG.md` section for the version and no unreleased notes in `.changeset/` (`scripts/release-notes.mjs`; warnings in a dry run, skipped with `--metadata-only`). |
| `scripts/version-packages.mjs` | `versionPackages` | `pnpm version:packages`: Changesets calculates one version for the fixed `@umstack/*` group from the notes in `.changeset/`; the script writes the root `CHANGELOG.md` and the version mentions, or nothing if a check fails ([2026-12-24-release-notes-and-changelog.md](../decisions/2026-12-24-release-notes-and-changelog.md)). |
| `scripts/prepare-nightly.mjs` | `scripts/prepare-nightly.mjs:11-87` | Plans & rewrites disposable CI checkout manifests to `<base>-nightly.<UTC YYYYMMDDHHmmss>.<runId>.<attempt>`, rewriting internal `workspace:*` specs to `workspace:<version>` so published nightlies pin matching internal versions without touching Git or the lockfile. |

## CI/CD & Publishing Pipelines

All workflows share `.github/actions/setup` (SHA-pinned `actions/setup-node` +
`pnpm/action-setup`) and `.github/actions/verify/action.yml:1-40` (order:
`scripts/tests/*.test.mjs` → `pnpm docs:components --check` → `pnpm build` → `pnpm size` → `pnpm typecheck` →
`pnpm test` → Playwright Chromium `pnpm test:e2e`, uploading `playwright-report/` +
`test-results/` for 7 days):

- **CI (`.github/workflows/ci.yml:1-40`):** Push to `main` and PRs; matrix on Node `24` (engine
  floor) and `26` (current LTS); `pnpm install --frozen-lockfile --strict-peer-dependencies`,
  `pnpm peers check`, then `verify`.
- **Publish rehearsal (`rehearse-publish` job in `ci.yml`):** `scripts/rehearse-publish.mjs`
  stages and approves every tarball on one throwaway localhost registry, then publishes them directly
  to another and installs them in a clean consumer.
- **Tagged Publish (`.github/workflows/publish.yml`):** `v*` tags, or manual dispatch (dry run by
  default); serialized under `concurrency.group: npm-publish` (`queue: max`). Three jobs:
  `prepare-and-verify` runs `check-release.mjs`, install and `verify`, then uploads tarballs;
  `publish-npm` (OIDC Trusted Publishing, provenance) and `publish-github-packages`
  (`GITHUB_TOKEN`, only when the owner matches the package scope) upload those same tarballs with
  `scripts/publish-tarballs.mjs`, which skips versions already published or staged. On npm, stable
  and `next` versions are staged and become installable only when a maintainer approves them with
  2FA ([2026-12-24-staged-npm-publishing.md](../decisions/2026-12-24-staged-npm-publishing.md)).
- **Nightly Builds (`.github/workflows/nightly.yml`):** No schedule until the first stable release;
  `workflow_dispatch` on the default branch only; same three jobs and concurrency group;
  `prepare-nightly.mjs` sets the version after the frozen install, tarballs are kept for 14 days as
  `umstack-nightly-<version>`, then published under `--tag nightly` without approval, from the
  `npm-nightly` GitHub environment.

## Consumer Tooling: `@umstack/mcp`, `skills/`, `@umstack/cli`, `playground`

### `@umstack/mcp` + Distributable Agent Skills
- **Static catalog build (`packages/mcp/scripts/generate-catalog.ts:19-112`):** Parses all 7
  adapter `src/index.ts` barrels + local source imports as text (never executing DOM or
  framework runtimes), enriches metadata from `playground/src/registry.ts`, bundles the 17 flat
  `docs/components/*.md` guides + `heroui-parity.md` + `umsystem-style-provenance.md` +
  `packages/core/src/types.ts` + `packages/core/src/css/theme.css` into `dist/catalog.json`, and
  copies root `skills/` (`umstack-components`, `umstack-remix`) into `dist/skills/`.
- **Runtime contract (`packages/mcp/src/server.ts:16-159`):** Read-only stdio `McpServer`
  (`@modelcontextprotocol/server@2.6.0`, `zod@4.6.7`). Routes SDK `debug`/`warn` logs to
  `stderrLogger` (`packages/mcp/src/server.ts:16-19,78`) so JSON-RPC `stdout` framing is never
  corrupted. Pre-builds normalized search records and `Map` indices once inside `createServer`.
- **Tools & resources (`packages/mcp/src/server.ts:82-156`):** 5 read-only tools
  (`list_components`, `get_component`, `get_setup`, `list_guides`, `get_guide`) and 3 finite
  resource families (`umstack://catalog`, `umstack://setup/<framework>`,
  `umstack://guide/<slug>`).
- **Intentional boundaries
  ([2026-12-02-adapter-parity-fixes.md](../decisions/2026-12-02-adapter-parity-fixes.md)):**
  Bundles flat `docs/components/*.md` guides (not the 112 generated `<slug>/AGENTS.md` files);
  whitespace-only `category` in `list_components` intentionally returns empty results; consumers
  must keep copied skills and the MCP snapshot aligned with their installed `@umstack/*`
  release.

### `@umstack/cli` (`packages/cli/`)
- Exposes binary `library` (`packages/cli/package.json:7-8`), bundling a Node ESM
  executable that externalizes `node:` imports and its one dependency, `oxc-parser`.
- Scoped strictly to **2 starter templates in 7 framework versions** (`counter`, `toggle`;
  `packages/cli/src/registry.ts:1-445`) — **not** an installer for the full component catalog.
- **Framework of `add` (`packages/cli/src/adapters.ts`):** `--framework`, or the one that the
  closest `package.json` names, up to the root of the repository. An `@umstack/*` adapter counts
  before a framework. With none, several, or no `package.json` it stops before writing. `init`
  shares the detection, but takes the first match and falls back to `web`.
- **Atomic & non-destructive `add` (`packages/cli/src/add.ts:16-86`):** Resolves and
  validates *all* requested component names before creating directories or writing files (so one
  typo leaves output untouched), skips existing files, deduplicates repeated names and printed
  peer dependencies, and exits non-zero on unknown commands or missing `-o`/`--output` values.
- **Preview-first `migrate` (`packages/cli/src/migrate.ts`):** Applies the ordered list in
  `packages/cli/src/migrations/index.ts` to files Git does not ignore. Writes only with
  `--write`, refuses uncommitted work without `--allow-dirty`, and leaves a file alone when a
  second pass over the result would still change it.

### `@umstack/oxlint-plugin` (`packages/oxlint-plugin/`)
- Ten rules, two of them only for Remix. They check JSX, Vue and Svelte files, Angular templates and `um-*` elements in
  any of these, but no plain HTML files. Rules stay silent when a file does not show enough.
- Templates are read from disk with the compiler of the application (`vue/compiler-sfc`, `svelte/compiler`,
  `@angular/compiler`). Without the compiler, or with unfinished code, a template gives no findings
  ([2027-01-01-lint-templates.md](../decisions/2027-01-01-lint-templates.md)).
- Depends on adapter contracts: dialog title parts, close callbacks, `Button`'s default type and Remix
  construction-time `setup`. Change the matching rule when one of them changes
  ([2026-12-24-oxlint-plugin.md](../decisions/2026-12-24-oxlint-plugin.md)).

### `@umstack/icons` (`packages/icons/`)
- 34 icon definitions as plain data and one entry per framework. No package depends on it except the
  playground; core keeps its own `src/icons.ts`.
- Some shapes come from Feather (MIT) and Lucide (ISC). `LICENSES.md` ships with the package and holds
  both notices ([2026-12-25-themes.md](../decisions/2026-12-25-themes.md)).

### `playground` (`playground/`)
- Private Vite 8 multi-framework demo & EN/UK documentation site (`pnpm dev`, port `3000`;
  `playground/vite.config.ts:8-25`).
- `playground/src/registry.ts` is the shared catalog metadata source consumed by both the site
  and `@umstack/mcp`.
- Mounts real adapter roots lazily via `playground/src/previews.ts` with mandatory navigation
  disposal guards; uses Lightning CSS (`css.transformer: 'lightningcss'`, `build.cssMinify: 'lightningcss'`)
  and preserves `:dir()` via `css.lightningcss.exclude: Features.DirSelector` and `build.cssTarget: 'esnext'`
  (`playground/vite.config.ts`).
- Runs Node unit tests (`playground/package.json:9`: `node --test tests/*.test.mjs` covering
  `i18n` and `theme`) during `pnpm test`.

## Key Decision Records

- [2026-11-13-shared-ci-and-release-validation.md](../decisions/2026-11-13-shared-ci-and-release-validation.md)
  · [2026-11-13-nightly-builds.md](../decisions/2026-11-13-nightly-builds.md) ·
  [2026-11-13-node-26-support.md](../decisions/2026-11-13-node-26-support.md) ·
  [2026-11-13-distributable-mcp-and-skills.md](../decisions/2026-11-13-distributable-mcp-and-skills.md)
  ·
  [2026-11-22-component-guides-and-accessibility.md](../decisions/2026-11-22-component-guides-and-accessibility.md)
  ·
  [2026-12-02-verify-package-entry-files.md](../decisions/2026-12-02-verify-package-entry-files.md)
  · [2026-12-13-dependency-refresh.md](../decisions/2026-12-13-dependency-refresh.md)
