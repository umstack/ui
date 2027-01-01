# Agent instructions for the CLI

## Scope and source map

This guide covers `packages/cli/`, published as `@umstack/cli` with the `library` executable. Read the [root guide](../../AGENTS.md) first.

- [src/index.ts](src/index.ts) parses `add`, `list`, `doctor`, `init`, `codemod`, `report`, `snippets`, `migrate`, and `-o`/`--output`, loading subcommands on demand.
- [src/add.ts](src/add.ts) runs `add` and `list`. [src/adapters.ts](src/adapters.ts) names the seven adapters and finds the one of a project; `init` and `doctor` use it too.
- [src/doctor.ts](src/doctor.ts) runs the checks. [src/installed.ts](src/installed.ts) finds packages the way Node does and reads lockfiles, [src/versions.ts](src/versions.ts) compares ranges, and [src/styles.ts](src/styles.ts) finds the files that load the shared CSS.
- [src/init.ts](src/init.ts) plans the setup, [src/entry.ts](src/entry.ts) places the imports, and [src/theme.ts](src/theme.ts) writes the theme file.
- [src/codemod.ts](src/codemod.ts) runs `library codemod`. [src/codemods/convert.ts](src/codemods/convert.ts) is the engine; `from-heroui.ts` and `from-react-aria.ts` are tables of rules, built from the helpers in `rules.ts`.
- [src/report.ts](src/report.ts) sums up the usage that [src/usage.ts](src/usage.ts) finds in one file. [src/markup.ts](src/markup.ts) reads tags of HTML, Vue and Svelte.
- [src/snippets.ts](src/snippets.ts) writes the VS Code snippets that `scripts/vscode-snippets.mjs` generates during the build. They are not kept in the repository.
- [src/catalog.ts](src/catalog.ts) exposes the workspace metadata that [vite.config.ts](vite.config.ts) adds at build time from `scripts/component-catalog-source.mjs`.
- [src/files.ts](src/files.ts) holds the Git checks and all reading of project files.
- [src/migrate.ts](src/migrate.ts) parses `library migrate`. [src/run-migrations.ts](src/run-migrations.ts) selects files, previews and writes for both `migrate` and `codemod`.
- [src/migrations/](src/migrations/index.ts) holds one file per migration and their ordered list. [src/syntax.ts](src/syntax.ts) wraps `oxc-parser`; [src/edits.ts](src/edits.ts) applies and prints text edits.
- [src/registry.ts](src/registry.ts) defines `RegistryEntry` and embeds the component source templates, one file per framework. The registry currently contains `counter` and `toggle`; it is not the full adapter catalog.
- [vite.config.ts](vite.config.ts) builds an ES module Node executable, externalizing `node:` imports and the `oxc-parser` runtime dependency. Preserve the executable shebang in the entry source.
- [package.json](package.json) declares the binary, build/check scripts, and published `dist` files.

## Adding or changing templates

- Add entries to the CLI registry, not the playground registry. Each entry needs a unique name, a description, and one file for each of the seven adapters. `templateDependencies` holds what the files of a framework need. Keep runtime imports out of `registry.ts`: Node and Vite configurations load it directly.
- Write each version the normal way for its framework: React hooks, Vue `<script setup lang="ts">`, Svelte 5 runes, Solid 2 signals, standalone Angular signal components, a Remix `Handle` with a render closure, and a light-DOM custom element that uses `um-*` elements. Never emit React imports or hooks for Remix. Use the file name that is usual there (`Counter.vue`, `counter.tsx`).
- All versions have the same behavior, labels and accessibility. [cli-templates-contract.ts](../core/test-support/cli-templates-contract.ts) checks this with clicks in the `cli-templates` test of each adapter. Extend it for a new entry.
- Template code is stored in strings, so checking the CLI does not check the generated component. `pnpm check:samples` compiles every version with the compiler of its framework. Escape backticks when editing nested strings.
- `add` never guesses the framework. It takes `--framework` or the only framework in the closest `package.json` (an `@umstack/*` adapter counts first), and otherwise stops before writing and names the option.
- Keep `add` non-destructive: existing files are skipped. Every requested name is resolved before anything is written, so one unknown name leaves the output untouched. Preserve the default `components` directory, explicit output handling (`-o`, `--output`, `--output=<dir>`; a missing value is an error), unknown-component errors, and name/dependency deduplication. Unknown commands exit non-zero; no command, `help`, `-h`, and `--help` print usage.
- `add` prints dependency requirements; it does not install dependencies or modify a consumer's package manifest. Keep help text consistent with actual arguments.
- Use temporary directories for copy-command verification so checks cannot overwrite repository or consumer files. Do not run an installation or registry publish as a smoke test.

## Rules for commands that read or change projects

- Never change a file that a person wrote without showing the change first, and never replace one as a whole. Stop with exit code 1 before the first write when a file cannot be read.
- Print paths relative to the given folder and package requests through `printableRequest`, so output holds no tokens or user names.
- Stay silent when a version cannot be compared. A false alarm is worse than a missed one.
- A codemod rule must keep the meaning of the code. Add a prop only after comparing both implementations, extend the `everything.tsx` fixture, and leave a note for what cannot be converted. The tests compile the fixtures against `@umstack/react`.

## Adding a migration for a breaking change

Add one in the same change that breaks a public name, prop, type, or copied template, if an application can already depend on the old form. Skip it when no application could have used the old form, and say so in the decision record.

1. Write `tests/fixtures/migrate/before/` files from real old code (`git show <commit>:<path>`), and the expected `after/` files. The `after/` files must also be valid input that produces no edits.
2. Add `src/migrations/<name>.ts` and append it to the list in [src/migrations/index.ts](src/migrations/index.ts). Names are public: never rename or reuse one.
3. Find code through the parser and the package import, never by component name alone. Return edits only where the old behavior is certain to be preserved; return a `manual` entry with the reason for everything else.
4. Return no edits for migrated code. The runner runs each migration on its own output and leaves the file alone if that still finds edits or new problems.
5. Add a refusal test for each case the migration reports, and prove the migrated code against the real package where a test can (see `packages/remix/src/__tests__/cli-templates.test.tsx`).
6. Update the table in [README.md](README.md) and link the migration from the decision record.

Vue, Svelte, and Angular templates have no parser here yet. A migration that must change them should load `@vue/compiler-sfc`, `svelte/compiler`, or `@angular/compiler` from the application, so the syntax matches its version, and report the file when the compiler is missing. Until then, report such files instead of editing them.

A migration is wrong when the old name belongs to someone else: `library-cli`, the former name of this package, is another author's package on npm, so it is not renamed automatically.

## Verification

From the repository root:

```sh
pnpm --filter @umstack/cli typecheck
pnpm --filter @umstack/cli build
pnpm --filter @umstack/cli test
node packages/cli/dist/index.js list
```

The test script builds the executable, then runs Node integration tests in isolated temporary directories. These cover output paths, missing/unknown names, existing-file preservation, repeated requests, dependency deduplication, filesystem failures, and `migrate`. Never run `migrate --write` on a real application as a check. For template changes, also run `pnpm check:samples` after a build and the `cli-templates` test of each adapter (`pnpm --filter @umstack/vue test cli-templates`): copying a template successfully does not validate its compilation or runtime behavior. A successful CLI build alone does not validate generated components or every adapter.
