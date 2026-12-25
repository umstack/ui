# 10-Screen Agent Evaluation Set

This folder defines ten realistic UI screen tasks (`tasks.json`) and a local, deterministic scoring script (`score.mjs`) to measure how well an AI coding agent uses umstack components, props, accessibility rules, and framework boundaries.

It makes **no network calls and invokes no paid model** automatically. You run your chosen agent (with or without `@umstack/mcp` and the consumer skills in `skills/`), save the ten generated files into a directory, and score them locally.

## How to run an evaluation

1. Create an empty output folder for the run, for example:

   ```sh
   mkdir -p /tmp/umstack-eval-baseline
   mkdir -p /tmp/umstack-eval-with-mcp
   ```

2. Hand each prompt in `evals/agent-screens/tasks.json` to your agent (Claude Code, Codex, or another client) and ask it to write `<task.id><task.fileExtension>` inside your output folder.
   - **Baseline run:** disconnect `@umstack/mcp` and do not load `skills/umstack-*`.
   - **Assisted run:** connect `@umstack/mcp` (`node packages/mcp/dist/index.js`) and load `skills/umstack-components` plus the matching framework skill (`umstack-react`, `umstack-vue`, `umstack-svelte`, `umstack-angular`, `umstack-remix`, `umstack-solid`).

3. Score each folder with the local rubric script:

   ```sh
   pnpm eval:screens /tmp/umstack-eval-baseline
   pnpm eval:screens /tmp/umstack-eval-with-mcp
   ```

   Pass `--json` for machine-readable output, `--task <id>` to score one screen, or `--framework <fw>` to override the task's default framework (for example, scoring all ten screens in `react`).

## Scoring rubric (100 points per screen)

| Dimension | Points | What is checked |
| --- | --- | --- |
| Component choice | 30 | Uses appropriate umstack components for the task and avoids anti-patterns (such as 500 checkboxes instead of `MultiAutocomplete`). |
| Public API & props | 25 | Uses public `@umstack/*` imports, valid prop names and enum values from `docs/props-manifest.json`, Remix `setup` vs render placement, and Solid 2 / Remix 3 runtime boundaries. |
| Accessibility & interaction | 30 | Labels on fields, accessible names on icon-only buttons and dialogs (`AlertDialogHeading` / `ModalHeader` / `DrawerHeader`), `onOpenChange` on controlled dialogs, `type="submit"` inside forms, no nested interactive controls. |
| Styling & domain rules | 15 | Imports `@umstack/core/css`, avoids hardcoded inline hex/rgb colors, avoids `parseFloat` on `MoneyField`, avoids `MaskedInput` for phones. |

A screen passes when its score is **>= 80**, it has **0 error diagnostics**, it includes all required component groups, and it uses public package imports.

## Verify the scorer on the saved sample screens

```sh
pnpm eval:screens evals/agent-screens/fixtures/good   # exits 0 (10/10 pass)
pnpm eval:screens evals/agent-screens/fixtures/bad    # exits 1 (0/10 pass)
node --test scripts/tests/agent-screens-eval.test.mjs
```
