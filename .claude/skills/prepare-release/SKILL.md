---
name: prepare-release
description: Run the workspace release-readiness checklist across all public @umstack/* packages (lockstep versions, peer baselines, exports, component guides, MCP catalog, builds, typechecks, and unit/script tests). Use when preparing a version bump, release tag, or pre-publish verification.
---

# Prepare a release

Check [docs/framework-support.md](../../../docs/framework-support.md), [docs/publishing.md](../../../docs/publishing.md), [docs/nightly-builds.md](../../../docs/nightly-builds.md), [scripts/check-release.mjs](../../../scripts/check-release.mjs), and [.github/workflows/publish.yml](../../../.github/workflows/publish.yml) for the current release and publishing contract. Never publish packages or push tags unless explicitly instructed.

## Steps

1. **Check workspace cleanliness and version alignment**
   - Inspect `git status` and ensure no unrelated or generated artifacts are staged.
   - Verify every public manifest in `packages/*/package.json` shares the intended lockstep version (excluding private `playground/package.json`).
   - If bumping versions, check version snippets in `packages/mcp/README.md` so install commands match the release.

2. **Verify peers, scripts, and generated guides**
   ```sh
   pnpm peers check
   node --test scripts/tests/*.test.mjs
   pnpm docs:components --check
   ```

3. **Run full workspace build, typecheck, and unit tests**
   ```sh
   pnpm build
   pnpm typecheck
   pnpm test
   ```
   - `pnpm build` runs `scripts/check-package-exports.mjs` to prove every manifest entry target exists on disk.
   - Confirm `@umstack/mcp` passes its catalog, stdio, and consumer declaration checks (`pnpm --filter @umstack/mcp test`).

4. **Rehearse publication locally**
   ```sh
   node scripts/check-release.mjs --dry-run
   pnpm rehearse:publish
   ```
   - The dry run warns when a public package lacks `repository`, `homepage`, or `bugs`; a real release fails on them.
   - The rehearsal rebuilds first (right after `pnpm build`, use `node scripts/rehearse-publish.mjs --skip-build`) and only talks to a localhost registry for `@umstack/*`.

5. **Check decision records and handoff**
   - Confirm substantive changes have records in `docs/decisions/`, and that breaking ones have a CLI migration or a recorded reason for not having one.
   - Remind the owner that a pushed tag only stages the release on npm, and that they must [approve it](../../../docs/publishing.md#approve-a-release). Never approve or reject staged versions yourself.
   - Report exact commands run, pass/fail counts, and anything not run locally (such as Chromium `pnpm test:e2e`, which runs in CI before publication).
