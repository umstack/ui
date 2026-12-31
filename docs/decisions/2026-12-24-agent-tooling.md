# Repository agent guidance, Claude Code tooling, and consumer Solid 2 skill

Date: 2026-12-24

## Decision

Expand repository agent guidance and Claude Code tooling while keeping context budget tight and enforcing guardrails deterministically:

1. **Area `AGENTS.md` guides and `@AGENTS.md` shims:** Add focused `AGENTS.md` guides (under 45 lines each) for `packages/mcp/`, `e2e/`, `scripts/`, `docs/`, `.github/`, `skills/`, `packages/core/src/css/`, and `packages/core/test-support/`. Add a one-line `CLAUDE.md` containing `@AGENTS.md` next to all 18 non-root hand-authored guides (10 existing + 8 new). Index the new guides in root `AGENTS.md`, keep root `CLAUDE.md` in parity, and add a root `llms.txt` following the `llmstxt.org` v2.1 specification for agents without MCP access.
2. **Contributor workflows and read-only reviewers:** Add five project skills under `.claude/skills/` (`add-component`, `fix-bug-test-first`, `component-guides`, `review-adapter-parity`, `prepare-release`) and three read-only reviewer subagents under `.claude/agents/` (`adapter-parity-reviewer`, `a11y-reviewer`, `css-token-reviewer`) with `tools: Read, Grep, Glob` and no pinned `model`. *Update 2026-12-31:* `review-adapter-parity` repeated the checklist of the `adapter-parity-reviewer` agent, so it was merged into the agent; four project skills remain.
3. **Deterministic safety and reminder hooks:** Configure `.claude/settings.json` (only `hooks`, with zero permission-widening, env, or MCP additions) running four dependency-free Node scripts under `.claude/hooks/` via exec form (`node`, `["${CLAUDE_PROJECT_DIR}/.claude/hooks/..."]`):
   - `PreToolUse` (`Edit|Write`): `block-generated-edits.mjs` (blocks `dist/`, `docs/components/<slug>/AGENTS.md`, `.svelte-kit/`, `.svelte-check/`, `.angular-build/` with edit targets) and `block-remix-react-imports.mjs` (blocks `react`/`react-dom` imports in `packages/remix/` JS/TS files).
   - `PreToolUse` (`Bash`): `block-unsafe-git.mjs` (tokenizes shell commands and blocks `git add -A`/`--all`, `git add .`/`./`, and `git commit -a`/`--all` without false positives on quoted text, `git add ./file`, `--amend`, or paths with spaces). *Update 2026-12-31:* a redirection anywhere in the command (`git add 2>&1 .`), `bash -c '...'` bodies and loop or condition bodies no longer hide these commands, and other spellings of the whole tree (`./.`, `..`, `:/`, `*`), `git add -u` without a path and `git commit -- .` are blocked too. The body of a heredoc with a quoted delimiter is text, unless a shell on the same line reads it.
   - `PostToolUse` (`Edit|Write`): `remind-component-guides.mjs` (injects `additionalContext` after editing `scripts/component-examples/`, adapter `src/index.ts`, or adapter `package.json`).
4. **Consumer skill for Solid 2 and MCP bundle boundary:** Add `skills/umstack-solid/` (`SKILL.md` + `references/solid-patterns.md`) covering Solid 2 breaking differences from Solid 1 (`@solidjs/web`, `jsxImportSource`, `omit`, `MaybeAccessor<T>` hooks, batched writes). Update `packages/mcp/scripts/generate-catalog.ts` to copy only skill subdirectories into `dist/skills/` so contributor-only `skills/AGENTS.md` and `skills/CLAUDE.md` are excluded from the published `@umstack/mcp` package, and assert this in `packages/mcp/test/catalog.test.ts`.
5. **Anti-rot test suite:** Add `scripts/tests/agent-guidance.test.mjs` verifying `@AGENTS.md` shims, `llms.txt` structure and links, all relative Markdown links and concrete file paths, all referenced `pnpm` scripts and `--filter` names, skill/agent YAML frontmatter and read-only tool lists, `.claude/settings.json` boundaries, and table-driven child-process tests (blocked, allowed, malformed input) for every hook.

## Reasoning and boundaries

- **Why sibling `CLAUDE.md` shims are required:** Per the official Claude Code memory docs (`https://code.claude.com/docs/en/memory.md`), Claude Code's default `claude-md-or-agents-md` mode only reads `AGENTS.md` directly when no `CLAUDE.md` exists in the working directory or any ancestor directory. Because this repo has a root `CLAUDE.md`, subdirectory `AGENTS.md` files would otherwise be skipped by Claude Code. Placing `@AGENTS.md` in a sibling `CLAUDE.md` ensures on-demand loading when Claude accesses those directories, and Claude Code deduplicates the file if a user switches to `claude-md-and-agents-md`.
- **What was intentionally left out:**
  - `packages/web/src/elements/AGENTS.md`: `packages/web/AGENTS.md` is already 72 lines focused almost entirely on `src/elements/um-*.ts`, and `packages/web/CLAUDE.md` loads it for anything under `src/elements/`. Adding another guide two levels down would duplicate existing guidance and waste context tokens.
  - `CLAUDE.md` shims inside the 112 generated `docs/components/<slug>/` folders: those are per-component reference guides read explicitly rather than directory-scoped contributor guides.
  - Consumer skills for React, Vue, Svelte, or Angular: their standard idioms are already surfaced directly in `@umstack/mcp`'s `get_component` source snapshots, and React/Solid/Angular Button/Input wrapper migrations are concurrently in flight on sibling branches. Solid 2's consumer runtime split from Solid 1 (`@solidjs/web` vs `solid-js/web`, `omit` vs `splitProps`) is the one gap models consistently hallucinate and is independent of those migrations.
  - Permission allow rules, env vars, or MCP servers in `.claude/settings.json`: omitted so project settings never widen agent permissions.
- **Coordination boundaries:** Existing `packages/{core,web,remix,react,solid,angular,vue,svelte}` source and `AGENTS.md` files, `playground/`, `docs/components/native-html.md`, `.github/workflows/`, `packages/*/package.json`, and `scripts/check-release.mjs` were not edited; volatile wrapper/publish details were linked rather than repeated.

## Verification

- `node --test scripts/tests/*.test.mjs` — all script and agent-guidance tests (including table-driven child-process hook tests) passed.
- `pnpm --filter @umstack/core build` — passed.
- `pnpm --filter @umstack/mcp build && pnpm --filter @umstack/mcp typecheck && pnpm --filter @umstack/mcp test` — passed (16/16 tests, including `umstack-solid` bundling and exclusion of `skills/AGENTS.md` / `skills/CLAUDE.md`).
- `pnpm docs:components --check` — verified all 112 component guides for 7 frameworks.
- Hook latency benchmark confirmed each hook script finishes well below 200 ms.
- Not run: live Claude Code session hook execution (hooks were verified by spawning the exact Node scripts with official JSON payloads on stdin) and Playwright E2E (`pnpm test:e2e`, run only on request).
