---
name: fix-bug-test-first
description: Fix a bug or regression test-first in @umstack/core or any framework adapter, proving the regression test fails before changing production code and passes after, and opening the final report with the required root-cause paragraph. Use for any bug report, regression fix, or when asked for test-first fixes.
---

# Fix a bug test-first

Follow the test-first rule under "Component changes and testing" in [AGENTS.md](../../../AGENTS.md). Every bug or regression fix must prove a failing regression test before modifying production code.

## Steps

1. **Locate root cause and blast radius**
   - Read the failing component across `packages/core/` and the affected adapter(s) plus their `AGENTS.md` guides.
   - Check whether the bug lives in a shared core controller/CSS rule or repeats across multiple adapters (`web`, `remix`, `react`, `vue`, `svelte`, `solid`, `angular`). If shared, prefer fixing in `@umstack/core` and extending a shared contract in `packages/core/test-support/`.

2. **Write the regression test first and prove it red**
   - Add a focused, deterministic test reproducing the exact reported symptom (no real `setTimeout`/`requestAnimationFrame` waits; clean up DOM in `afterEach`).
   - Run the targeted test and verify it fails on the reported behavior:
     ```sh
     pnpm --filter @umstack/<pkg> test <test-file>
     ```
   - If edits already exist in a shared checkout and you need to prove the test red cleanly, run the test against the baseline in a detached worktree rather than stashing or overwriting shared files.

3. **Implement the minimal fix**
   - Edit source files only (never `dist/` or generated `docs/components/<slug>/AGENTS.md`).
   - If you changed `@umstack/core`, rebuild core before checking or testing consumers:
     ```sh
     pnpm --filter @umstack/core build
     ```
   - If you changed `@umstack/angular`, rebuild Angular before running its tests (`dist/` is tested):
     ```sh
     pnpm --filter @umstack/angular build
     pnpm --filter @umstack/angular test
     ```

4. **Verify and report**
   - Re-run the focused regression test to confirm it passes, then run package `typecheck` and `test` for every touched package (plus `pnpm docs:components --check` if exports changed).
   - Open your final report with a short **root-cause paragraph** naming:
     1. The exact failing code path (`file:line`).
     2. Why that code produced the symptom.
     3. Whether the fix was confirmed on the reported case or only reproduced in unit tests (jsdom does not prove browser layout or native top-layer behavior).
