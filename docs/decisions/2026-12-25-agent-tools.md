# Agent tools, machine-readable props manifest, framework skills, and 10-screen eval set

Date: 2026-12-25

## Decision

Implemented the `agent-tools` group (items 727–731) on branch `feat/250-agent-tools` as a cohesive, manifest-driven pipeline with zero new runtime dependencies:

1. **Machine-readable props manifest (731):**
   - `pnpm props:manifest` (`--check` in CI) writes `docs/props-manifest.json`: every public component's props, values, defaults, events, slots, Remix `setup`/`render` stage, two-way bindings, and selectors, for all seven frameworks.
   - The TypeScript compiler reads the types (`scripts/props-program.mjs`, `props-types.mjs`, `props-extractors.mjs`). A first version read the sources with regular expressions and differed from the published types in almost every React and Solid component, so it was replaced.
   - A component or declaration the generator does not understand stops it with an error. It never writes an empty list.
   - Components come from the adapter barrels, so a new one needs no manual entry. After combining branches, run the command again; never merge the file by hand.

2. **`check_code` and `find_component` in `@umstack/mcp` (727, 728):**
   - `check_code` reads imports first, so a `Link` of a router or a `Switch` of Solid is not taken for ours. It checks props, values, two-way bindings, HTML attributes, accessible names, dialogs, forms, Remix `setup`, and framework boundaries. It reads text and does not replace a typecheck. A false alarm is a bug: all guide examples must pass.
   - `find_component` ranks by how rare the matching words are in names, English and Ukrainian descriptions, props, and `packages/mcp/src/component-needs.json` (situations people describe in other words). No phrase has a boost in code, so a new component is found by its descriptions alone.
   - Both are plain TypeScript exported from `@umstack/mcp/tools`, so the scorer and the playground run the same code as the server. The manifest is also the `umstack://props` resource and part of `get_component`.

3. **Dedicated consumer skills for React, Vue, Svelte, and Angular (730):**
   - Added `skills/umstack-react`, `skills/umstack-vue`, `skills/umstack-svelte`, and `skills/umstack-angular` (each with a concrete `references/*-patterns.md` guide) alongside `umstack-remix` and `umstack-solid`.
   - Extended `skills/umstack-components/SKILL.md` to reference all six framework companion skills plus `find_component`, `check_code`, and `umstack://props`, while remaining usable without an MCP connection.
   - All seven skills bundle automatically into `@umstack/mcp/dist/skills/`.

4. **10-screen agent evaluation benchmark (729):**
   - `evals/agent-screens/tasks.json` defines ten realistic screen prompts spanning all seven frameworks.
   - `evals/agent-screens/score.mjs` (`pnpm eval:screens`) gives up to 100 points: component choice 20, behavior 30, public API & props 20, accessibility 20, styling & domain 10. Each task lists `requirements` (state, conditions, repeated items, places), and the screen must compile. Naming the right components is not enough to pass.
   - Ten good and ten bad screens are saved in `evals/agent-screens/fixtures/`; `scripts/tests/agent-screens-eval.test.mjs` also breaks the good ones one mistake at a time.
   - `pnpm check:examples` compiles the good screens, the skill samples, and the component guides with each framework's compiler in CI.
   - No paid API or external agent is invoked automatically; `evals/agent-screens/README.md` documents how the owner runs baseline and MCP-assisted agent runs locally and compares scores.

5. **Playground pages:**
   - Added `#agent-tools` (`playground/src/views/agent-tools.ts`) with live interactive `find_component`, live `check_code`, all seven consumer skills, and the 10-screen eval task table.
   - Added `#props-manifest` (`playground/src/views/props-manifest.ts`) with searchable/filterable component props across all seven frameworks, shared core union types, and copy/download JSON actions.
   - Both pages support English and Ukrainian, dark mode, logical CSS properties for RTL, home/getting-started links, and Command Palette search discovery.

## Boundaries and verification limits

- `@umstack/mcp` remains strictly read-only (`readOnlyHint: true`, `destructiveHint: false`, `openWorldHint: false`, `.strict()` Zod schemas) and never reads or mutates consuming project files.
- `e2e/agent-tools.spec.ts` covers keyboard navigation, live finder/checker interaction, and manifest filtering in Chromium, but Playwright was **not run** because browser automation was not authorized for this pass.
- **Second pass after wave 1 & 2 merge:** Run `pnpm props:manifest` and rebuild `@umstack/mcp` after the other 26 groups land on `merge/umstack-250` so `docs/props-manifest.json` and `dist/catalog.json` include every newly added component automatically.
