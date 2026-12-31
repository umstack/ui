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

3. Build the packages once (`pnpm build`), then score each folder:

   ```sh
   pnpm eval:screens /tmp/umstack-eval-baseline
   pnpm eval:screens /tmp/umstack-eval-with-mcp
   ```

   Every screen is compiled by its framework's compiler against the built packages. `--no-compile` skips that when there is no build. `--json` prints machine-readable output, `--task <id>` scores one screen, and `--framework <fw>` replaces the task's framework (for example, to score all ten screens in `react`).

## Scoring rubric (100 points per screen)

| Dimension | Points | What is checked |
| --- | --- | --- |
| Component choice | 20 | Suitable umstack components for the task, without anti-patterns such as 500 checkboxes instead of `MultiAutocomplete`. |
| Behavior | 30 | The `requirements` of the task in `tasks.json`: the components are connected to data and state, stand in the right place, and appear at the right time. |
| Public API & props | 20 | The screen compiles; public `@umstack/*` imports, valid props and values, the Remix `setup`/render split, and Solid 2 / Remix 3 boundaries. |
| Accessibility & interaction | 20 | Labels on fields, names on icon-only buttons and dialogs, `onOpenChange` on controlled dialogs, `type="submit"` inside forms, no nested interactive controls. |
| Styling & domain rules | 10 | Imports `@umstack/core/css`, no hardcoded colors, no `parseFloat` on `MoneyField`, no `MaskedInput` for phones. |

The score compares runs. A screen **passes** only when it compiles, has no error diagnostics, contains every required component and no forbidden one, imports the public package and the CSS, and meets every requirement of the task. Naming the right components is not enough.

### Requirements

Each entry of `requirements` describes at least `count` (1 by default) tags of `component`:

| Key | Meaning |
| --- | --- |
| `inside`, `outside` | A component that must, or must not, contain it. A part may live in another function or variable of the file. |
| `props` | Names with `\|` alternatives. The value is a literal, `true` (any value), `"bound"` (an expression), `"controlled"` (two-way binding, or a value with a change handler) or `"state"` (the value is also read elsewhere, for example to filter rows). |
| `content` | It has text or a label. |
| `conditional`, `repeated` | It is rendered under a condition, or for each item of a list. |
| `code` | A pattern that the code must contain, instead of a component. |
| `why` | The sentence shown when the requirement is not met. |

The scorer reads the code and does not run the screen, so look at a few screens yourself before you trust a difference between two runs.

## Verify the scorer on the saved sample screens

```sh
pnpm eval:screens evals/agent-screens/fixtures/good   # exits 0 (10/10 pass)
pnpm eval:screens evals/agent-screens/fixtures/bad    # exits 1 (0/10 pass)
node --test scripts/tests/agent-screens-eval.test.mjs
```
