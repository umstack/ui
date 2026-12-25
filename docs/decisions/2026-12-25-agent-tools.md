# Agent tools, machine-readable props manifest, framework skills, and 10-screen eval set

Date: 2026-12-25

## Decision

Implemented the `agent-tools` group (items 727–731) on branch `feat/250-agent-tools` as a cohesive, manifest-driven pipeline with zero new runtime dependencies:

1. **Machine-readable props manifest (731):**
   - `scripts/props-manifest.mjs` and `scripts/generate-props-manifest.mjs` (`pnpm props:manifest` / `pnpm props:manifest --check`) extract every public component's props, resolved string-literal union values, default values, events, slots, Remix `setup`/`render`/`both` stages, Vue/Svelte/Angular bindable flags, and Angular/Web selectors directly from adapter and core TypeScript sources into `docs/props-manifest.json`.
   - Because discovery reads adapter barrels through `scripts/component-exports.ts`, components added by other groups are picked up automatically on regeneration without updating any manual list.
   - Web Component extraction follows class inheritance (`UmDialogBase`, `UmAutocompleteBase`, `UmCartesianChart`, `UmDateInput`, etc.) so inherited `observedAttributes` and custom events stay complete.

2. **Code rule checker and need-based component finder in `@umstack/mcp` (727, 728):**
   - `packages/mcp/src/code-checker.ts` (`check_code` MCP tool) validates code snippets across all seven frameworks (`react`, `remix`, `vue`, `svelte`, `solid`, `angular`, `web`) against both static rules (accessible names on icon buttons, fields, and dialogs; controlled dialog `onOpenChange`; idle form buttons; nested interactive controls; Remix/React and Solid 2 boundaries; internal imports; direct inline hex/rgb colors; `MoneyField` `parseFloat`; `PhoneField` vs `MaskedInput`) and manifest-driven checks (unknown prop suggestions, enum value validation with sibling-prop hints like `variant="primary"` -> `color="primary"`, and Remix setup-only prop placement).
   - `packages/mcp/src/component-finder.ts` (`find_component` MCP tool) ranks components by natural-language UI needs in English and Ukrainian (for example `"choose many from 500"` -> `MultiAutocomplete`), layering scale/intent disambiguation over manifest-derived prop capability signals and catalog metadata so newly added components are found automatically.
   - Both modules are pure TypeScript with zero Node or MCP SDK runtime dependencies and are exported via `@umstack/mcp/tools` so the eval scorer and the playground interactive views execute the exact same logic as the MCP server.
   - `@umstack/mcp` embeds `docs/props-manifest.json` in `dist/catalog.json`, exposes it as the read-only `umstack://props` resource, and attaches per-framework props/events/slots/tagName to `get_component`.

3. **Dedicated consumer skills for React, Vue, Svelte, and Angular (730):**
   - Added `skills/umstack-react`, `skills/umstack-vue`, `skills/umstack-svelte`, and `skills/umstack-angular` (each with a concrete `references/*-patterns.md` guide) alongside `umstack-remix` and `umstack-solid`.
   - Extended `skills/umstack-components/SKILL.md` to reference all six framework companion skills plus `find_component`, `check_code`, and `umstack://props`, while remaining usable without an MCP connection.
   - All seven skills bundle automatically into `@umstack/mcp/dist/skills/`.

4. **10-screen agent evaluation benchmark (729):**
   - `evals/agent-screens/tasks.json` defines ten realistic screen prompts spanning all seven frameworks.
   - `evals/agent-screens/score.mjs` (`pnpm eval:screens`) scores any submission directory on a transparent 100-point rubric (component choice 30, public API & props 25, accessibility & interaction 30, styling & domain 15) using `docs/props-manifest.json` and `checkCode`.
   - Saved ten passing reference screens in `evals/agent-screens/fixtures/good/` and ten failing reference screens in `evals/agent-screens/fixtures/bad/`, covered by `scripts/tests/agent-screens-eval.test.mjs`.
   - No paid API or external agent is invoked automatically; `evals/agent-screens/README.md` documents how the owner runs baseline and MCP-assisted agent runs locally and compares scores.

5. **Playground pages:**
   - Added `#agent-tools` (`playground/src/views/agent-tools.ts`) with live interactive `find_component`, live `check_code`, all seven consumer skills, and the 10-screen eval task table.
   - Added `#props-manifest` (`playground/src/views/props-manifest.ts`) with searchable/filterable component props across all seven frameworks, shared core union types, and copy/download JSON actions.
   - Both pages support English and Ukrainian, dark mode, logical CSS properties for RTL, home/getting-started links, and Command Palette search discovery.

## Boundaries and verification limits

- `@umstack/mcp` remains strictly read-only (`readOnlyHint: true`, `destructiveHint: false`, `openWorldHint: false`, `.strict()` Zod schemas) and never reads or mutates consuming project files.
- `e2e/agent-tools.spec.ts` covers keyboard navigation, live finder/checker interaction, and manifest filtering in Chromium, but Playwright was **not run** because browser automation was not authorized for this pass.
- **Second pass after wave 1 & 2 merge:** Run `pnpm props:manifest` and rebuild `@umstack/mcp` after the other 26 groups land on `merge/umstack-250` so `docs/props-manifest.json` and `dist/catalog.json` include every newly added component automatically.
