# Agent instructions for `skills/`

Read [repository instructions](../AGENTS.md) first. This directory holds **distributable consumer skills** shipped inside `@umstack/mcp` (`dist/skills/`) for applications consuming `@umstack/*` packages.

## Consumer skills vs contributor skills

- **`skills/` (this folder):** For *external consumers* installing `@umstack/*` in their own apps (`umstack-components`, `umstack-react`, `umstack-vue`, `umstack-svelte`, `umstack-angular`, `umstack-remix`, `umstack-solid`). Bundled into `@umstack/mcp/dist/skills/`.
- **`.claude/skills/`:** For *maintainers developing this repository* (adding components, bug fixes, guide regeneration, parity reviews, release checks). Never put repo-maintainer workflows in `skills/`.

## Authoring rules and traps

- **Valid frontmatter:** Start `SKILL.md` with YAML frontmatter containing lowercase kebab-case `name` (matching the directory name) and a trigger-rich `description`.
- **Every `references/*.md` link is tested:** `packages/mcp/test/catalog.test.ts` parses every `](references/...)` link in each consumer `SKILL.md` and fails if any target is missing or empty.
- **No repo-internal imports:** Consumer skills run in projects that do not have this monorepo checked out. Never tell consumers to import from `packages/...` or edit `scripts/...`; always use public `@umstack/*` package imports and instruct agents to verify against installed declarations if the MCP snapshot version differs.
- **Every code block compiles:** `pnpm check:examples` compiles each `tsx`, `vue`, `svelte` and Angular `ts` block of the framework skills, so write whole files, not fragments.
- **Work without MCP:** Every consumer skill must remain usable when `@umstack/mcp` is not connected (falling back to installed `package.json` exports and `.d.ts` files).
- **Bundle boundary:** `packages/mcp/scripts/generate-catalog.ts` copies only skill subdirectories into `dist/skills/`; this `AGENTS.md` and sibling `CLAUDE.md` are excluded from the published tarball.
- **When adding a new consumer skill:** Also update `packages/mcp/README.md` install instructions and `packages/mcp/test/catalog.test.ts`.

## Verification

```sh
pnpm --filter @umstack/mcp test
node --test scripts/tests/agent-guidance.test.mjs
pnpm check:examples   # After pnpm build
```
