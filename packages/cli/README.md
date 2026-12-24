# @umstack/cli

CLI for umstack applications. It copies the Remix 3 starter templates (`counter`, `toggle`) and updates your code for breaking changes in `@umstack/*` packages.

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

## Update your code for breaking changes

```sh
npx @umstack/cli migrate                 # preview the current directory
npx @umstack/cli migrate src --write     # change the files under src
```

A run without `--write` only prints the changes. `--write` stops when the Git repository has uncommitted changes, or when there is no Git repository; `--allow-dirty` overrides that. Files ignored by Git are skipped. Running a migration again changes nothing.

| Migration | Changes | Reports for you to change |
| --- | --- | --- |
| `remix-component-props` | Typed Remix components written for the 0.x runtime, including `counter.tsx` and `toggle.tsx` copied before 2026-11-13: `(handle, setup)` and `(props) => ...` become reads from `handle.props`. Elements with `setup={...}` stay as they are. | Components it cannot change safely, and a `package.json` that still asks for the 0.x runtime |
| `input-default-value` | `Input` from `@umstack/react` and `@umstack/solid`: a literal `value` without a change handler becomes `defaultValue`, because `value` now blocks typing | Other `value` expressions, spread props, and `um-inp` in Angular templates |

`--list` shows the migrations and `--only <name>` runs one. Migrations follow direct imports from the package, so they do not see an `Input` that your own module re-exports. No current migration affects Vue or Svelte files. Review the diff, then run your formatter, type check, and tests.

## License

MIT
