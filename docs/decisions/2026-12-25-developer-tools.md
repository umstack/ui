# Developer tools (items 718–726 and 732)

Date: 2026-12-25

## Decision

The tools live in the two packages that already exist, `@umstack/cli` and `@umstack/oxlint-plugin`. There is no
new package and no new runtime dependency.

| Item | Result |
| --- | --- |
| 718 | `library doctor` |
| 719 | `library init` |
| 720 | Lint rule `no-raw-colors`, a warning |
| 721 | Lint rule `no-nested-interactive`, an error |
| 722 | Lint rule `no-deprecated-props`, a warning |
| 723 | `library snippets` |
| 724, 725 | `library codemod heroui` and `library codemod react-aria` |
| 726 | `library report` |
| 732 | `pnpm figma:connect` and [the steps for the owner](../figma/code-connect.md). Nothing is connected yet |

The playground describes all of them at `#developer-tools`. The [CLI README](../../packages/cli/README.md) and
the [plugin README](../../packages/oxlint-plugin/README.md) are the documentation for users.

`scripts/component-catalog-source.mjs` reads component names, elements, peer ranges and tokens from the source.
Both packages take the result in when they are built, so a new component needs no change in a list.

## Reasoning and boundaries

- **Commands that write show the change first.** `init`, `codemod` and `snippets` write only with `--write`.
  They never replace a file that a person wrote, never write outside the project, and stop before the first
  write when a file has uncommitted changes or cannot be read.
- **A codemod converts all uses of a component in a file, or none.** Both libraries can stay installed side by
  side, so leaving a component alone is always safe, and half a conversion is not. The converted test files
  compile against `@umstack/react`.
- **The codemods are not migrations.** `library migrate` covers breaking changes of umstack and runs all its
  migrations at once. Someone who updates umstack does not want to leave HeroUI by accident.
- **An old prop name is a suggestion, not an automatic fix.** `isDisabled` does nothing today. Renaming it
  switches the behavior on. Only `noDismiss` and `noKeyboardDismiss` of the React dialogs mean the same as the
  current names, so `oxlint --fix` changes those. This is the only exception to "no automatic fixes" in the
  [plugin decision](2026-12-24-oxlint-plugin.md).
- **A color gets a suggestion only when a token has the same value.** A guess would turn red into black.
- **Generated snippets are not kept in the repository.** The CLI build makes them. A copy in `.vscode/` would
  conflict in every branch that adds a component, and contributors to umstack rarely write application code.
- **Figma links are never made up.** `pnpm figma:connect` writes files only for components with a real link. The
  files are Code Connect templates (`.figma.ts`), because version 2 of the Figma tool refuses `.figma.tsx`.
- **`report` prints no Git or web address** from a `package.json`, because it can hold a token.

## Known limits

- The codemods read one file at a time and convert the components listed in the CLI README.
- `report` does not see a version that is installed above the given folder.
- The lint rules do not read stylesheets or `className`. Since 2027-01-01 they read Vue, Svelte and Angular templates
  ([record](2027-01-01-lint-templates.md)).
