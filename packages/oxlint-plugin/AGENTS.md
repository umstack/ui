# Agent instructions for the Oxlint plugin

## Scope and source map

This guide covers `packages/oxlint-plugin/`, published as `@umstack/oxlint-plugin`. Read the [root guide](../../AGENTS.md) first. The [README](README.md) documents every rule for users.

- [src/index.ts](src/index.ts) exports the plugin. `meta.name` is the rule prefix, `@umstack`.
- [recommended.json](recommended.json) turns on every rule; `test/plugin.test.ts` names the rules that only warn. Users extend it by path, so keep it at the package root.
- [src/components.ts](src/components.ts) lists the component names the rules know. Keep it free of imports; a test loads it directly.
- [src/legacy-props.ts](src/legacy-props.ts) lists old prop names. `test/legacy-props.test.ts` compares the list with the source types of the JSX adapters. For Vue, Svelte, Angular and `um-*`, the catalog decides which current prop exists.
- [src/catalog.ts](src/catalog.ts) exposes the button and link components, the accent colors, the tags of Angular and Web Components and the props of the template adapters that [vite.config.ts](vite.config.ts) reads from the source during the build.
- [src/jsx.ts](src/jsx.ts) resolves JSX tags to adapter imports and reads static props, Remix `setup` and rendered content.
- [src/names.ts](src/names.ts) decides whether content can give a control its accessible name.
- `src/rules/` has one file per rule. Every rule is written once, for JSX.
- `src/templates/` lets the same rules check other templates. [find.ts](src/templates/find.ts) finds the template of a file and loads the compiler of the application; `vue.ts`, `svelte.ts` and `angular.ts` turn its syntax tree into JSX nodes ([tree.ts](src/templates/tree.ts)); [with-templates.ts](src/templates/with-templates.ts) runs a rule on them and places the findings.

## Adding or changing a rule

- Start from evidence: a documented contract, a fixed bug or a decision record. Confirm that `tsc` accepts the mistake and that it fails at run time.
- **Stay silent when unsure.** Spread props, unknown components and unknown expressions must not produce a report. Add a `valid` case for each way the code could be correct.
- Check every adapter separately; defaults and callbacks differ between them. For example, `onClose` on `Drawer` is a close request in React and Solid but not in Remix.
- Do not add an automatic `fix` that can change behavior or looks. Use a suggestion, and none when the result is a guess.
- Oxlint gives plugins no type information. Decide from the syntax and scopes of one file.
- A new rule needs an entry in `src/index.ts` and `recommended.json`, a README section with the rule name as heading, and correct and incorrect cases in `test/<rule>.test.ts` and, when it applies to templates, in `test/templates.test.ts`.
- When an adapter changes a default or renames a component used here, update the rule in the same change.

## Traps

- Oxlint passes a plugin only the script of a `.vue` or `.svelte` file, and its places count from the start of that script. Only an inline Angular template can be marked exactly.
- A rule sees nodes built from a template. They have `type`, `range`, `parent` and the fields that the rules read, and `sourceCode` has only `getText`. A rule that needs scopes or comments must check for them first.
- The compilers throw on unfinished code and may be missing. Both mean no findings, never a crash.
- Tests import `dist/`, so the published bundle is what runs. `pnpm test` builds first; `typecheck` writes the declarations it needs.
- `test/repository.test.ts` lints the playground, the generated component examples and the CLI templates of all adapters. A finding there is either a real mistake in the example or a false alarm in the rule. Decide which before changing either.
- Do not add ESLint. The owner chose Rust tools ([decision](../../docs/decisions/2026-12-24-oxlint-plugin.md)). Types come from `@oxlint/plugins`, which must stay out of `dist/index.js` and `dist/index.d.ts`.
- Columns in Oxlint's `RuleTester` start at 0. Do not turn on its `eslintCompat` mode.

## Verification

```sh
pnpm --filter @umstack/oxlint-plugin typecheck
pnpm --filter @umstack/oxlint-plugin test
```
