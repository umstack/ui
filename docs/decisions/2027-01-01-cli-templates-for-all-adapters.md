# CLI templates for all seven adapters

Date: 2027-01-01

## Decision

The owner decided that `@umstack/cli` must work for all adapters. `add` and `list` were the gap: they knew only Remix. Now `counter` and `toggle` exist for all seven. The agent chose the details below, not the owner.

- **`add` never guesses.** It uses `--framework`, or the only framework in the closest `package.json`, up to the root of the Git repository. An `@umstack/*` adapter counts before a framework. With no framework, several, or no `package.json`, it stops before writing and names the option.
- **Outside a project this is a breaking change.** `add` used to write the Remix version there. A file for the wrong framework is worse than one more option, so there is no default.
- **`init` shares the detection but keeps its own choice:** the first match, or `web`. It shows its plan before it writes, and `add` does not.
- **The files use plain HTML of the framework**, as the Remix ones did, and need no `@umstack/*` package. Only the Web Components version uses `um-button` and `um-toggle-button`.
- **Names follow each framework.** Vue and Svelte files start with a capital letter. The change event is `onToggle` in React, Remix, Svelte and Solid, `toggle` in Vue, and `toggled` in Angular and Web Components, because the browser already has an event named `toggle`.
- **The `heroui` and `react-aria` codemods stay React only.** Those libraries exist only for React.

No migration is needed: files that were already copied keep working.

## Checks

One shared contract clicks through every version in the tests of its adapter, and `pnpm check:samples` compiles every version with the compiler of its framework. Tests use jsdom; no browser was started.

## Known gaps

- No migration can change Vue, Svelte or Angular templates yet. None needs to so far; `migrate` only reports `um-inp` in Angular templates.
- `init` prints the imports for Svelte, Nuxt and HTML entries instead of writing them.
