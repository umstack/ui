# @umstack/cli

Developer tools and templates for umstack applications: project diagnostics (`doctor`), style/theme setup (`init`), VS Code snippets (`snippets`), HeroUI and React Aria codemods (`codemod`), cross-app usage reports (`report`), breaking-change migrations (`migrate`), and Remix 3 starter templates (`add`, `list`).

## Usage

```sh
npx @umstack/cli list
pnpm dlx @umstack/cli add counter toggle --output src/components
```

Or install it and run the `library` binary:

```sh
pnpm add -D @umstack/cli
pnpm exec library list
```

## Check project health (`doctor`)

```sh
npx @umstack/cli doctor                 # human-readable report
npx @umstack/cli doctor apps/web --json # machine-readable JSON for CI
```

Checks `@umstack/core` and adapter lockstep alignment, framework peer minimums (including `react`/`react-dom` parity and Remix-vs-React separation), duplicate `@umstack/*` packages in nested `node_modules` or lockfiles, and missing `@umstack/core/css` imports. Exits with code `1` when any error is found.

## Set up styles and theme (`init`)

```sh
npx @umstack/cli init --accent #2563eb          # dry run (preview only)
npx @umstack/cli init --accent #2563eb --write  # create theme CSS and update entry file
```

Detects the adapter and entry file, creates a light/dark `--um-*` override stylesheet, and inserts `@umstack/core/css` and theme imports. Safe to run twice: existing theme files and imports are left untouched.

## Migrate from HeroUI or React Aria Components (`codemod`)

```sh
npx @umstack/cli codemod --list
npx @umstack/cli codemod heroui src             # dry run preview
npx @umstack/cli codemod heroui src --write     # apply safe edits
npx @umstack/cli codemod react-aria src --write
```

Rewrites imports, component renames, and safe prop mappings via `@babel/parser`, verifies idempotency on every file, checks Git cleanliness before `--write` (override with `--allow-dirty`), and reports non-trivial differences (`HeroUIProvider`, `ModalContent`, `classNames`, `DialogTrigger`, render-prop children, `PressEvent` handlers) with line numbers. Also available via `library migrate --only from-heroui` and `--only from-react-aria`.

## Report component, prop, and version usage (`report`)

```sh
npx @umstack/cli report apps/web apps/admin
npx @umstack/cli report apps/web apps/admin --markdown
npx @umstack/cli report apps/web apps/admin --json
```

Scans one or more application directories for `@umstack/*` versions, JSX imports/props (including renamed, namespace, and Remix `setup` props), and `um-*` custom elements in HTML/Vue/Svelte/Angular files. Highlights version drift across apps.

## Install VS Code snippets (`snippets`)

```sh
npx @umstack/cli snippets           # dry run preview
npx @umstack/cli snippets --write   # writes .vscode/umstack.code-snippets
```

Generates autocomplete snippets from live workspace component exports, registered `um-*` Web Components, adapter imports, and core CSS theme tokens.

## Update your code for breaking changes (`migrate`)

```sh
npx @umstack/cli migrate                 # preview the current directory
npx @umstack/cli migrate src --write     # change the files under src
```

A run without `--write` only prints the changes. `--write` stops when the Git repository has uncommitted changes, or when there is no Git repository; `--allow-dirty` overrides that. Files ignored by Git are skipped. Running a migration again changes nothing.

| Migration | Changes | Reports for you to change |
| --- | --- | --- |
| `remix-component-props` | Typed Remix components written for the 0.x runtime, including `counter.tsx` and `toggle.tsx` copied before 2026-11-13: `(handle, setup)` and `(props) => ...` become reads from `handle.props`. Elements with `setup={...}` stay as they are. | Components it cannot change safely, and a `package.json` that still asks for the 0.x runtime |
| `input-default-value` | `Input` from `@umstack/react` and `@umstack/solid`: a literal `value` without a change handler becomes `defaultValue`, because `value` now blocks typing | Other `value` expressions, spread props, and `um-inp` in Angular templates |

`--list` shows the migrations and `--only <name>` runs one (`from-heroui` and `from-react-aria` are also accepted by `--only`). Migrations follow direct imports from the package, so they do not see an `Input` that your own module re-exports. No current migration affects Vue or Svelte files. Review the diff, then run your formatter, type check, and tests.

## License

MIT
