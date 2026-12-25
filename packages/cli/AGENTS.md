# Agent instructions for the CLI

## Scope and source map

This guide covers `packages/cli/`, published as `@umstack/cli` with the `library` executable. Read the [root guide](../../AGENTS.md) first.

- [src/index.ts](src/index.ts) parses `add`, `list`, `doctor`, `init`, `codemod`, `report`, `snippets`, `migrate`, and `-o`/`--output`, loading subcommands on demand.
- [src/doctor.ts](src/doctor.ts) checks `@umstack/*` version alignment, framework peer minimums, duplicate installs, and missing `@umstack/core/css` imports.
- [src/init.ts](src/init.ts) sets up shared styles and a theme CSS file with dry-run preview by default and idempotent `--write`.
- [src/codemod.ts](src/codemod.ts) and `src/codemods/` (`from-heroui.ts`, `from-react-aria.ts`, `shared.ts`) migrate HeroUI / NextUI v2 and React Aria Components codebases with dry-run preview, Git cleanliness checks, and idempotency verification.
- [src/report.ts](src/report.ts) reports per-app component, prop, and package version usage (text, JSON, Markdown) and cross-app version drift.
- [src/snippets.ts](src/snippets.ts) writes `.vscode/umstack.code-snippets` generated from live workspace exports.
- [src/catalog.ts](src/catalog.ts) exposes build-time workspace metadata injected by [vite.config.ts](vite.config.ts) from `scripts/component-catalog-source.mjs` and `scripts/vscode-snippets.mjs`.
- [src/files.ts](src/files.ts) holds shared Git safety and project file discovery helpers.
- [src/migrate.ts](src/migrate.ts) runs `library migrate`: options, the Git check, file selection, the preview, and writing.
- [src/migrations/](src/migrations/index.ts) holds one file per migration and their ordered list. [src/syntax.ts](src/syntax.ts) wraps `@babel/parser`; [src/edits.ts](src/edits.ts) applies and prints text edits.
- [src/registry.ts](src/registry.ts) defines `RegistryEntry` and embeds the component source templates. The registry currently contains `counter` and `toggle`; it is not the full adapter catalog.
- [vite.config.ts](vite.config.ts) builds an ES module Node executable, externalizing `node:` imports and the `@babel/parser` runtime dependency. Preserve the executable shebang in the entry source.
- [package.json](package.json) declares the binary, build/check scripts, and published `dist` files.

## Adding or changing templates

- Add entries to the CLI registry, not the playground registry. Each entry needs a unique name, description, output filenames/content, and required dependencies.
- Templates target Remix. Import from `@remix-run/component`, use a `Handle` and a render closure, and update mutable state through `handle.update()`. Never emit React imports or hooks.
- Template code is stored in strings: TypeScript checking the CLI does not typecheck the generated component. Check generated code separately when changing its behavior; preserve literal template syntax when editing nested strings.
- Keep `add` non-destructive: existing files are skipped. Every requested name is resolved before anything is written, so one unknown name leaves the output untouched. Preserve the default `components` directory, explicit output handling (`-o`, `--output`, `--output=<dir>`; a missing value is an error), unknown-component errors, and name/dependency deduplication. Unknown commands exit non-zero; no command, `help`, `-h`, and `--help` print usage.
- `add` prints dependency requirements; it does not install dependencies or modify a consumer's package manifest. Keep help text consistent with actual arguments.
- Use temporary directories for copy-command verification so checks cannot overwrite repository or consumer files. Do not run an installation or registry publish as a smoke test.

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

The test script builds the executable, then runs Node integration tests in isolated temporary directories. These cover output paths, missing/unknown names, existing-file preservation, repeated requests, dependency deduplication, filesystem failures, and `migrate`. Never run `migrate --write` on a real application as a check. For template changes, also check the generated code itself: copying a template successfully does not validate its compilation or runtime behavior. A successful CLI build alone does not validate generated components or every adapter.
