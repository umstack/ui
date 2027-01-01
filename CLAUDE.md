# umstack

Read [AGENTS.md](AGENTS.md) and the relevant package's `AGENTS.md` first. This file summarizes workspace structure and key gotchas for Claude Code and must stay in parity with [AGENTS.md](AGENTS.md).

## Project Structure

pnpm workspace monorepo (see [docs/framework-support.md](docs/framework-support.md) for current peer baselines):

- `packages/core/` — `@umstack/core`: shared types, CSS, theme tokens, and framework-independent state/controllers (`@internationalized/date` runtime dep; zero framework deps)
- `packages/icons/` — `@umstack/icons`: tree-shakeable 24x24 icon set usable across all seven frameworks ([packages/icons/AGENTS.md](packages/icons/AGENTS.md))
- `packages/web/` — `@umstack/web`: light-DOM Web Components (`um-*` custom elements)
- `packages/react/` — `@umstack/react`: React 19 adapter (native HTML)
- `packages/vue/` — `@umstack/vue`: Vue 3.5+ adapter (native HTML SFCs, `<script setup>`)
- `packages/angular/` — `@umstack/angular`: Angular 22 adapter (standalone signal components, native HTML; `@angular/core` + `@angular/common` peers)
- `packages/solid/` — `@umstack/solid`: Solid 2 adapter (`solid-js` + `@solidjs/web`, `omit` rather than `splitProps`; native HTML)
- `packages/remix/` — `@umstack/remix`: Remix 3 adapter (`@remix-run/component` `Handle<Props>`, zero-arg render closure, `mix={[on(...)]}`, `ref(...)`; never import React)
- `packages/svelte/` — `@umstack/svelte`: Svelte 5 adapter (native HTML, runes, `$bindable`, `$effect`)
- `packages/cli/` — `@umstack/cli`: copies the `counter` and `toggle` starter templates for the framework of the project (all seven adapters); `migrate` updates consumer code for breaking changes
- `packages/mcp/` — `@umstack/mcp`: read-only MCP server and bundled component catalog ([packages/mcp/AGENTS.md](packages/mcp/AGENTS.md), [README](packages/mcp/README.md))
- `packages/oxlint-plugin/` — `@umstack/oxlint-plugin`: Oxlint rules for applications using the React, Remix and Solid adapters ([packages/oxlint-plugin/AGENTS.md](packages/oxlint-plugin/AGENTS.md))
- `skills/` — distributable consumer skills (`umstack-components`, `umstack-react`, `umstack-vue`, `umstack-svelte`, `umstack-angular`, `umstack-remix`, `umstack-solid`; see [skills/AGENTS.md](skills/AGENTS.md))
- `playground/` — interactive catalog and multi-framework demos (`pnpm dev`, port 3000)
- Additional area guides (each paired with a `@AGENTS.md` shim): [packages/core/src/css/AGENTS.md](packages/core/src/css/AGENTS.md), [packages/core/test-support/AGENTS.md](packages/core/test-support/AGENTS.md), [docs/AGENTS.md](docs/AGENTS.md), [scripts/AGENTS.md](scripts/AGENTS.md), [e2e/AGENTS.md](e2e/AGENTS.md), [.github/AGENTS.md](.github/AGENTS.md). Contributor skills, read-only reviewers, and hooks live in `.claude/`; [llms.txt](llms.txt) indexes guides for agents without MCP access.

## Architecture & CSS Pattern

- **Core** owns shared types, CSS (`@layer components` with `data-*` selectors and `--um-*` tokens), and reusable behavior/controllers (dialogs, collections, autocomplete, dates, pagination, checkbox groups, upload, toast timer, stepper, etc.).
- **Adapters** import `@umstack/core/css/<component>` and shared types/helpers from `@umstack/core`. Prefer native HTML controls ([docs/components/native-html.md](docs/components/native-html.md)), follow [docs/heroui-parity.md](docs/heroui-parity.md) for component scope, and match [docs/nextui-v2-styles.md](docs/nextui-v2-styles.md) for visual styles.
- Every framework adapter renders native HTML and works without `@umstack/web`; do not wrap `um-*` elements in an adapter. Inspect the target component and its package `AGENTS.md` before changing it.

## Commands & Build Order

```sh
pnpm build                    # Build all packages + scripts/check-package-exports.mjs
pnpm size                     # Check built component sizes; pnpm size:update rebuilds and records them
pnpm typecheck                # Build @umstack/core first, then typecheck all packages
pnpm test                     # Run test scripts across all 13 workspace packages
pnpm lint                     # Oxlint: mistakes and import boundaries, no style rules (.oxlintrc.json)
pnpm check:unused             # knip: unused files, exports and dependencies (knip.jsonc)
pnpm check:published-types    # After a build: packs every package and checks that its types resolve for users
pnpm check:samples            # After a build: compiles the code samples of guides, skills and evals with each framework's compiler
pnpm docs:components --check  # Verify generated docs/components/<slug>/AGENTS.md guides
pnpm props:manifest --check   # Verify docs/props-manifest.json against adapter types
pnpm tokens:figma --check     # Verify docs/figma/ against the --um-* CSS
pnpm tokens:native --check    # Verify docs/native/ (Swift, Kotlin) against the --um-* CSS
pnpm css:scales --check       # Verify density.css and text-size.css against the component stylesheets
pnpm check:direction          # Find left/right rules that ignore dir="rtl"
pnpm a11y:evidence --check    # After a build: prove keyboard tables and page status against the live previews
pnpm check:localization       # Find hard-coded English, missing texts and missing plural forms
pnpm build:examples           # After a build: installs and builds examples/ with their real frameworks (network, minutes)
pnpm html-parity              # Compare the HTML of all seven adapters; pnpm html-parity:update records it
pnpm peers check              # Verify declared peer dependency ranges
pnpm dev                      # Start playground dev server (port 3000)
```

- Build `@umstack/core` first before running targeted adapter typechecks or builds (`vite build && tsgo -p tsconfig.build.json --emitDeclarationOnly && cp src/css/*.css dist/`).
- Build `@umstack/angular` before running `@umstack/angular` tests (they exercise `dist/`).
- Avoid concurrent `pnpm build` / `@umstack/core` builds in a shared checkout (`packages/core/dist/` collisions). In a symlinked-`node_modules` worktree, do not run `pnpm`; call `node_modules/.bin/<tool>` directly.
- Run `pnpm test:e2e`, `pnpm test:browser` (browser contracts of all seven adapters in headless Chromium, [Vitest Browser Mode](docs/decisions/2027-01-01-vitest-browser-mode.md); build `@umstack/angular` first), `pnpm test:visual` ([docs/visual-tests.md](docs/visual-tests.md)) or browser automation **only when explicitly requested**.

## Key Gotchas

- `tsconfig.base.json` sets `jsxImportSource: "@remix-run/component"` — non-Remix packages override JSX settings in their own `tsconfig.json` (`@solidjs/web` for Solid 2, React JSX for React).
- Core CSS lives in `@layer components`, which has lower cascade priority than unlayered styles — consuming apps and playground resets must stay layered or scoped.
- Remix components use `@remix-run/component` (`Handle<Props>`, reading changing props from `handle.props`, binding events via `mix={[on(...)]}` and DOM access via `ref(...)`). Never import `react`/`react-dom` or React hooks.
- Boolean HTML attributes on custom elements: pass `value || undefined` in JSX or `condition ? '' : null` in Angular so absent booleans do not render `="false"`.
- Vue SFCs must explicitly import `computed`, `ref`, `watch` from `vue` in `<script setup>`, and typecheck with `vue-tsc`. Svelte uses `svelte-check --tsgo --fail-on-warnings`.
- `docs/props-manifest.json` is generated from the component types: run `pnpm props:manifest` after changing a public prop, event or slot and after combining branches (on a conflict take either side, then run it). Never edit it by hand.
- Generated per-component guides live at `docs/components/<slug>/AGENTS.md`; edit examples in `scripts/component-examples/` and regenerate with `pnpm docs:components`.

## Testing, CI/CD & Workflow Rules

- Every workspace package (plus `node --test scripts/tests/*.test.mjs`) has automated tests. Keep tests high-signal and deterministic (no duplicate/smoke-only checks or real timer sleeps; clean up DOM in `afterEach`).
- A change that breaks existing application code adds a [CLI migration](packages/cli/AGENTS.md#adding-a-migration-for-a-breaking-change) in the same change.
- Bug and regression fixes are **test-first** (failing test before the change, passing after) and open their report with a short **root-cause** paragraph (`file:line`, mechanism, and confirmation level).
- **Release notes:** a change that users of a public package notice gets a note (`pnpm changeset`; `pnpm changeset --empty` when a shipped file changed with no visible effect). While `0.x`, breaking changes are `minor`. `pnpm version:packages` is a release step only. See [.changeset/README.md](.changeset/README.md) and [docs/publishing.md](docs/publishing.md#cut-a-release).
- Lint with **Oxlint** only (no ESLint, Prettier or Biome). There is no formatter: match the surrounding code and do not reformat files.
- **CI** (`.github/workflows/ci.yml` + `.github/actions/verify/action.yml`) runs on Node 24 and 26: frozen strict-peer install, `pnpm peers check`, `pnpm lint`, `pnpm check:unused`, `scripts/tests`, `pnpm docs:components --check`, `pnpm props:manifest --check`, `pnpm build`, `pnpm size`, `pnpm typecheck`, `pnpm check:published-types`, `pnpm check:samples`, `pnpm test`, `pnpm test:browser`, and Playwright E2E. `dependency-audit.yml` runs `pnpm check:dependencies` weekly and on lockfile changes. **CD** (`.github/workflows/publish.yml`) stages `@umstack/*` packages on npm on `v*` tags; a maintainer approves them before users can install them.
- Follow [AGENTS.md](AGENTS.md) for English replies, findings-before-dialog, Neon default agents, zsh quoting/arrays, secret and `~/.t3` boundaries, scoped dirty-tree commits, Conventional Commits (`type(scope): summary`), decision records in `docs/decisions/`, and omitting `Co-Authored-By` trailers.
