# Agent instructions for `@umstack/mcp`

Read [repository instructions](../../AGENTS.md) and [README.md](README.md) first. This package builds a read-only stdio MCP server (`dist/index.js`) and bundles the component catalog (`dist/catalog.json`) and consumer skills (`dist/skills/`) at build time.

## Source map

- `src/server.ts`: read-only MCP tools (`list_components`, `get_component`, `find_component`, `check_code`, `get_setup`, `list_guides`, `get_guide`), finite `umstack://` resources (`catalog`, `props`, `setup/<framework>`, `guide/<slug>`), strict Zod input schemas, and `stderrLogger`.
- `src/code-checker.ts`: pure rule checker validating code snippets against component rules, accessibility contracts, framework boundaries, and the machine-readable props manifest.
- `src/component-finder.ts`: need-based component finder (English and Ukrainian) combining intent/scale disambiguation with manifest-driven prop and catalog indexing.
- `src/tools.ts`: browser- and Node-safe subpath entry (`@umstack/mcp/tools`) exporting `checkCode`, `findComponent`, and props manifest types.
- `src/index.ts`: stdio CLI entry (`umstack-mcp` bin) loading `dist/catalog.json`.
- `src/catalog-types.ts` and `src/props-types.ts`: shared `frameworkIds`, `Catalog`, and `PropsManifest` types (also imported by `scripts/generate-component-guides.mjs`).
- `scripts/generate-catalog.ts`: derives `dist/catalog.json` from adapter manifests/barrels, `docs/props-manifest.json`, `playground/src/registry.ts`, `docs/components/*.md`, core types/theme, and copies consumer skills from `skills/`.
- `test/catalog.test.ts`, `test/server.test.ts`, `test/tools.test.ts`, `test/consumer.mts`: catalog integrity, MCP protocol/stdio isolation, code checker and component finder coverage, and strict NodeNext declaration checks.

## Traps and contracts

- **Never write to `stdout`:** `src/server.ts` defaults to `stderrLogger` so MCP SDK diagnostics never corrupt stdio JSON-RPC frames. Preserve that default.
- **No runtime UI imports in the generator:** `scripts/generate-catalog.ts` uses `scripts/component-exports.ts` to read barrels and follow relative imports as plain text. Wildcard re-exports (`export * from`) must stay parseable without executing DOM or framework code.
- **Keep tools strictly read-only:** Keep `readOnlyHint: true`, `destructiveHint: false`, `openWorldHint: false`, and `.strict()` Zod schemas. Never read or mutate consuming project files.
- **Bundled skills vs contributor guides:** `scripts/generate-catalog.ts` bundles consumer skill directories from `skills/` into `dist/skills/`; contributor-only `skills/AGENTS.md` and `skills/CLAUDE.md` must stay excluded from `dist/skills/`.
- **Generated output:** Edit `src/` and `scripts/`, never `dist/`.

## Verification

```sh
pnpm --filter @umstack/mcp build
pnpm --filter @umstack/mcp typecheck
pnpm --filter @umstack/mcp test
```

`test` builds first, checks emitted declarations against `tsconfig.consumer.json` (NodeNext), and runs `test/*.test.ts`, including spawning `dist/index.js` from an unrelated temp directory.
