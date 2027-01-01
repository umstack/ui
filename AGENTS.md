# Agent instructions for umstack

## Scope and package guides

This is a pnpm workspace for a shared component system, framework adapters, Web Components, a CLI, an MCP server with consumer skills, an Oxlint plugin, and a playground. Read this file and the relevant package's `AGENTS.md` before editing. Package guides describe the actual implementation and any migration gaps; do not assume every adapter has the same component coverage or behavior. Keep `AGENTS.md` and [CLAUDE.md](CLAUDE.md) in sync when repository guidance changes.

Read `docs/components/<slug>/AGENTS.md` before working on a public component. These guides link the source and include an example for each framework. Edit the examples in [scripts/component-examples/](scripts/component-examples/) and regenerate the guides with `pnpm docs:components`. Use the [media query and reduced motion guide](docs/hooks.md) for framework-native lifecycle examples.

| Directory | Responsibility and local guidance |
| --- | --- |
| `packages/core/` | [Shared types, CSS, and behavior helpers](packages/core/AGENTS.md) |
| `packages/icons/` | [Tree-shakeable icon set for all seven frameworks](packages/icons/AGENTS.md) |
| `packages/web/` | [Custom Elements for vanilla HTML/JS](packages/web/AGENTS.md) |
| `packages/remix/` | [Remix component adapter](packages/remix/AGENTS.md) |
| `packages/react/` | [React adapter](packages/react/AGENTS.md) |
| `packages/vue/` | [Vue adapter](packages/vue/AGENTS.md) |
| `packages/svelte/` | [Svelte adapter](packages/svelte/AGENTS.md) |
| `packages/solid/` | [Solid adapter](packages/solid/AGENTS.md) |
| `packages/angular/` | [Angular adapter](packages/angular/AGENTS.md) |
| `packages/cli/` | [CLI with `counter` and `toggle` starter templates for all seven adapters, checks, and consumer codemods](packages/cli/AGENTS.md) |
| `packages/mcp/` | [Read-only MCP server and component catalog](packages/mcp/AGENTS.md) |
| `packages/oxlint-plugin/` | [Oxlint rules for applications using the React, Remix and Solid adapters](packages/oxlint-plugin/AGENTS.md) |
| `skills/` | [Distributable consumer skills](skills/AGENTS.md) (`umstack-components`, `umstack-react`, `umstack-vue`, `umstack-svelte`, `umstack-angular`, `umstack-remix`, `umstack-solid`) |
| `playground/` | [Live examples and API reference](playground/AGENTS.md) |
| `packages/core/src/css/` | [Shared CSS layers and `--um-*` tokens](packages/core/src/css/AGENTS.md) |
| `packages/core/test-support/` | [Shared cross-adapter Vitest contract suites](packages/core/test-support/AGENTS.md) |
| `docs/` | [Generated guides, hand-authored contracts, decisions, and atlas](docs/AGENTS.md) |
| `scripts/` | [Export checks, component-guide generator, and release tooling](scripts/AGENTS.md) |
| `e2e/` | [Playwright Chromium specs and page objects](e2e/AGENTS.md) |
| `.github/` | [CI composite actions, Node matrix, and release workflows](.github/AGENTS.md) |

Each guide directory above includes a one-line `CLAUDE.md` (`@AGENTS.md`) so Claude Code loads it on demand alongside the root [CLAUDE.md](CLAUDE.md). Repository-maintainer skills, read-only reviewers, and safety hooks live under `.claude/`; [llms.txt](llms.txt) indexes the guides for agents without MCP access.

## Shared rules

- Prefer native HTML controls in every adapter wherever the component contract permits it. Use ARIA composites only for behavior HTML does not supply. See the [native HTML audit](docs/components/native-html.md) for foundations and exceptions.
- Follow [HeroUI parity notes](docs/heroui-parity.md) for component scope and [NextUI v2 styles](docs/nextui-v2-styles.md) for visual styling; do not replace NextUI v2 styles with v3 styling unless explicitly requested.
- Use **pnpm**, with the version in [package.json](package.json). Respect its Node engine requirement.
- Lint with **Oxlint** only; do not add ESLint, Prettier or Biome. Fix a finding or explain it in an `oxlint-disable-next-line` comment. There is no formatter: match the surrounding code and do not reformat files.
- Use **tsgo** for TypeScript checks and declaration emit, through package scripts. Keep the framework-specific Vue/Svelte/Angular compiler tooling used by those scripts.
- **Remix is not React.** In `packages/remix/` and Remix examples/templates, never import `react`/`react-dom` or use React hooks. Use `@remix-run/component`, its handle lifecycle, and individual `@remix-run/*` packages rather than the `remix` meta-package. Other adapters use their own framework APIs.
- Keep shared styling and reusable state/controller logic in `packages/core/`; preserve the CSS classes, `data-*` attributes, and `--um-*` theme properties consumed by adapters. Core must not depend on an adapter or framework runtime.
- Prefer single-lookup `Map`/`Set` idioms (such as reading `const value = map.get(key)` once and checking `undefined`) over redundant `.has()`/`.get()` pairs or repeated linear scans.
- Consult the target source and exports before choosing an implementation pattern. Framework adapters render native HTML and work without `@umstack/web`; do not wrap `um-*` elements in an adapter.
- Keep native form behavior, controlled/uncontrolled ownership, keyboard interaction, accessible names, focus restoration, and cleanup intact when changing components.
- Edit source, not `dist/`, `.svelte-check/`, `.svelte-kit/`, `.angular-build/`, or test/browser output. Do not reorganize flat component files merely to add guidance.

## Component changes and testing

1. Read the relevant package guide, component source, shared core types/styles/helpers, and existing tests.
2. Update the component and its public props/types. Keep `src/index.ts`, package export subpaths, and build entries aligned when adding a public component.
3. If sharing behavior across adapters, reuse core helpers and check the affected consumers. Component availability is not proof of feature parity.
4. Update [playground/src/registry.ts](playground/src/registry.ts) for public API/examples and [playground/src/previews.ts](playground/src/previews.ts) for live demos. Keep relevant [component docs](docs/components) and [parity notes](docs/heroui-parity.md) accurate.
5. When a change breaks code that applications already use, add a [CLI migration](packages/cli/AGENTS.md#adding-a-migration-for-a-breaking-change) in the same change.
6. Keep tests high-signal, fast, and deterministic: test observable behavior and contracts, clean up mounted DOM in `afterEach`, and avoid duplicate assertions, pure `toBeTruthy()` smoke tests, documentation-mirroring tests, or real `setTimeout`/`requestAnimationFrame` waits (use microtask flushes or scoped fake timers).
7. **Bug and regression fixes are test-first** (and any work where the owner asks for tests first): write a focused regression test from the reported case, confirm it fails before changing code, and confirm it passes after. To prove a test red after edits have already been made in a shared checkout, run it in a detached worktree rather than overwriting or stashing shared files. Open every bug or regression fix report with a short root-cause paragraph naming the failing code path (`file:line`), why it produced the symptom, and whether it was confirmed on the reported case or only reproduced in tests.

## Verification

Run these from the repository root:

```sh
pnpm build                    # Recursive package builds, then scripts/check-package-exports.mjs
pnpm size                     # Checks built component sizes against scripts/bench/bundle-sizes.json
pnpm typecheck                # Builds core first, then runs package typecheck scripts
pnpm test                     # Runs test scripts across all workspace packages
pnpm lint                     # Oxlint: mistakes and import boundaries, no style rules (.oxlintrc.json)
pnpm check:unused             # knip: unused files, exports and dependencies (knip.jsonc)
pnpm check:published-types    # After a build: packs every package and checks that its types resolve for users
pnpm check:samples            # After a build: compiles the code samples of guides, skills and evals with each framework's compiler
pnpm docs:components --check  # Verifies generated component guides (when examples/guides change)
pnpm props:manifest --check   # Verifies docs/props-manifest.json against adapter types
pnpm tokens:figma --check     # Verifies docs/figma/ against the --um-* CSS (when theme tokens change)
pnpm tokens:native --check    # Verifies docs/native/ (Swift, Kotlin) against the --um-* CSS
pnpm css:scales --check       # Verifies density.css and text-size.css (when a component stylesheet changes)
pnpm check:direction          # Find left/right rules that ignore dir="rtl"
pnpm a11y:evidence --check    # After a build: prove keyboard tables and page status against the live previews
pnpm check:localization       # Find hard-coded English, missing texts and missing plural forms
pnpm build:examples           # After a build: installs and builds examples/ with their real frameworks (network, minutes)
pnpm html-parity              # Compare the HTML of all seven adapters; pnpm html-parity:update records it
pnpm peers check              # Verifies peer ranges (when manifests/dependencies change)
```

Every workspace package (`core`, `icons`, `web`, all six framework adapters, `cli`, `mcp`, `oxlint-plugin`, and `playground`) defines a `test` script, and `node --test scripts/tests/*.test.mjs` covers workspace scripts. For targeted work, build `@umstack/core` first when consumers need its generated exports (`pnpm --filter @umstack/core build`), and build `@umstack/angular` before running its tests (`dist/` is tested). In a shared checkout, avoid running concurrent `pnpm build` or `@umstack/core` builds while another session is building or migrating, as overlapping writes to `packages/core/dist/` break sibling runs. In a detached worktree whose `node_modules` is symlinked to another checkout, do not run `pnpm`; invoke `node_modules/.bin/<tool>` directly.

CI fails when a component outgrows its recorded bundle size, starts loading another component or stylesheet, or has no recorded size yet (every new export). If that is intended, run `pnpm size:update` (rebuilds, then records) and commit `scripts/bench/bundle-sizes.json`; resolve merge conflicts in that file the same way.

`docs/props-manifest.json` is generated from the component types by `pnpm props:manifest`; never edit it or merge it by hand. Run that command after changing any public prop, event or slot, and after combining branches: on a merge conflict take either side, run it, and commit the result. `pnpm props:manifest --check` and `scripts/tests` fail when the file is out of date, and the command stops with the name of any component whose types it cannot read.

The playground development command is `pnpm dev` (port 3000). Run local E2E or browser automation only when explicitly requested; the existing command is `pnpm test:e2e`. `pnpm test:browser` runs the browser contracts of `packages/core/test-support` against all seven adapters with [Vitest Browser Mode](docs/decisions/2027-01-01-vitest-browser-mode.md) in headless Chromium (build `@umstack/angular` first). `pnpm test:visual` compares component screenshots in a container and is also run only on request; see [visual tests](docs/visual-tests.md). A build, typecheck, or jsdom test does not establish browser layout or native top-layer behavior. See [verification notes](docs/verification.md); dated checkpoints describe past runs, not current proof.

## Communication, shell, and security

- **English replies:** Reply in English (updates, questions, and final reports) even when the user writes in Ukrainian, unless they explicitly ask for Ukrainian. Keep quoted Ukrainian UI labels and i18n strings verbatim.
- **Question dialogs:** Before asking through an interactive dialog, write your findings and recommended default in the reply itself.
- **Delegated agents:** When the owner asks to "run agents" without naming a model, launch working delegates on Gemini 4 Neon (`antigravity`). Honor any model the owner explicitly names for a step.
- **Shell (zsh):** Quote shell globs and words starting with `=` (`--include='*.ts'`, `echo '===='`), never use `path` or `status` as shell loop variables, expand path lists as arrays (`"${files[@]}"`) rather than unquoted scalar strings (`$FILES`), and avoid zsh parameter-expansion flags such as `${(f)...}`.
- **Secrets and T3 state:** Keep tokens, `.env*` files, and credentials out of Git and tool output; never read, print, copy, or link local secret/env files. Read Antigravity/Neon threads only via T3 thread tools (`t3_thread_list`, `t3_thread_read`); never open, grep, search, or `cd` into `~/.t3/userdata/providers/antigravity/` or query `~/.t3/userdata/state.sqlite`.

## Session completion

- Preserve unrelated staged, modified, and untracked work, including other agents' files. Never use `git add -A`, `git add .`, or `git commit -a`; stage only task-owned paths explicitly, and inspect `git status` and `git diff --cached --check` before committing.
- Record substantive feature/fix decisions under `docs/decisions/`, including reasoning, affected boundaries, and verification limits.
- Add a release note with `pnpm changeset` when a change affects users of a public package, including edits under `skills/` or the guides bundled into `@umstack/mcp`. Tests, docs, playground, CI, and tooling need none; for a shipped file with no visible effect, use `pnpm changeset --empty`. While the version is `0.x`, a breaking change is `minor` and its text starts with `**Breaking:**`. Check a branch with `pnpm changeset status --since main` after `git add`. Do not run `pnpm version:packages` outside a release. See [.changeset/README.md](.changeset/README.md).
- Use Conventional Commits subjects: `type(scope): summary` (`feat`, `fix`, `refactor`, `test`, `docs`, `chore`, `perf`, `build`, or `ci`; lowercase kebab-case scope; lowercase imperative summary with no trailing period), such as `test(workspace): prune low-quality web tests, eliminate real timers, and cover core controllers`, with a concise Markdown body for substantive changes.
- Commit completed task-owned changes in each affected repository. Coordinate shared-index commits with other agents, avoid empty commits, and do not push unless requested.
- Do not add `Co-Authored-By` trailers (Claude or Codex). Report checks actually run and any remaining gaps.
