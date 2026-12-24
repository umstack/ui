# Agent instructions for the ESLint plugin

## Scope and source map

This guide covers `packages/eslint-plugin/`, published as `@umstack/eslint-plugin`. Read the [root guide](../../AGENTS.md) first. The [README](README.md) documents every rule for users.

- [src/index.ts](src/index.ts) exports the plugin and its `recommended` config. The rule namespace is `@umstack`.
- [src/components.ts](src/components.ts) lists the component names the rules know. Keep it free of imports; a test loads it directly.
- [src/jsx.ts](src/jsx.ts) resolves JSX tags to adapter imports and reads static props, Remix `setup` and rendered content.
- [src/names.ts](src/names.ts) decides whether content can give a control its accessible name.
- `src/rules/` has one file per rule.

## Adding or changing a rule

- Start from evidence: a documented contract, a fixed bug or a decision record. Confirm that `tsc` accepts the mistake and that it fails at run time.
- **Stay silent when unsure.** Spread props, unknown components and unknown expressions must not produce a report. Add a `valid` case for each way the code could be correct.
- Check React, Remix and Solid separately; defaults and callbacks differ between them. For example, `onClose` on `Drawer` is a close request in React and Solid but not in Remix.
- Do not add an automatic `fix` that can change behavior. Use a suggestion.
- Do not use type information or parser services, so the rules keep working with any parser.
- A new rule needs an entry in `src/index.ts`, a README section with the rule name as heading, and correct and incorrect cases in `test/<rule>.test.ts`.
- When an adapter changes a default or renames a component used here, update the rule in the same change.

## Traps

- Tests import `dist/`, so the published bundle is what runs. `pnpm test` builds first; `typecheck` writes the declarations it needs.
- `test/repository.test.ts` lints the playground, the generated component examples and the CLI templates. A finding there is either a real mistake in the example or a false alarm in the rule. Decide which before changing either.
- `eslint` is a peer dependency. The bundle must not include it.

## Verification

```sh
pnpm --filter @umstack/eslint-plugin typecheck
pnpm --filter @umstack/eslint-plugin test
```
