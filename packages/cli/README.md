# @umstack/cli

Tools for applications that use umstack: checks, setup, codemods, usage reports, editor snippets, migrations and starter templates for every framework.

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

`init`, `codemod`, `snippets` and `migrate` show what they would change. They write only with `--write`.

## Copy a starter component (`add`)

```sh
npx @umstack/cli add counter toggle
npx @umstack/cli add counter --framework vue --output src/components
```

| Framework | `--framework` | Files |
| --- | --- | --- |
| Web Components | `web` | `counter.ts`, `toggle.ts` (`<app-counter>`, `<app-toggle>`) |
| React | `react` | `counter.tsx`, `toggle.tsx` |
| Remix 3 | `remix` | `counter.tsx`, `toggle.tsx` |
| Vue | `vue` | `Counter.vue`, `Toggle.vue` |
| Svelte 5 | `svelte` | `Counter.svelte`, `Toggle.svelte` |
| Solid 2 | `solid` | `counter.tsx`, `toggle.tsx` |
| Angular | `angular` | `counter.ts`, `toggle.ts` |

All versions behave the same and use the same labels. `list` shows which frameworks each component supports.

`add` reads the framework from the closest `package.json`, in the current folder or above it, up to the root of the Git repository. An `@umstack/*` adapter there decides; without one, the framework itself does. When it finds no framework, more than one, or no `package.json`, it stops and writes nothing. Choose one with `--framework` then.

Files go to `components`, or to the folder after `-o` / `--output`. Existing files are skipped. `add` prints the packages that the files need and does not install them.

## Check an application (`doctor`)

```sh
npx @umstack/cli doctor
npx @umstack/cli doctor apps/web --json
```

`doctor` checks that:

- `@umstack/core` and the adapters have one version
- the framework has a version that the adapter supports, and `react` matches `react-dom`
- the application does not load two copies of umstack
- some file loads `@umstack/core/css`

It works with npm, pnpm, Yarn and Bun, also inside a workspace. Installed packages count first; without them it reads the lockfile and `package.json`. With Yarn Plug'n'Play it can only use those two. The exit code is `1` when something must be fixed.

## Set up the styles and a theme (`init`)

```sh
npx @umstack/cli init --accent 2563eb
npx @umstack/cli init --accent 2563eb --write
```

`init` creates `src/styles/umstack-theme.css` with your primary color, and imports it after `@umstack/core/css` in the file where the application starts. The text on the primary color becomes white or black, whichever has enough contrast. Write the color without `#`, or put it in quotes.

An existing theme file is never changed. `init` changes scripts and `.css` files only. For Sass, HTML, Svelte and similar entries it prints the two imports for you to add. `--write` stops when the entry file has uncommitted changes, unless you pass `--allow-dirty`.

## Move from HeroUI or React Aria Components (`codemod`)

```sh
npx @umstack/cli codemod heroui src
npx @umstack/cli codemod heroui src --write
npx @umstack/cli codemod react-aria src --write
```

| Codemod | From | Converts to `@umstack/react` |
| --- | --- | --- |
| `heroui` | HeroUI 2 and NextUI 2 | `Avatar`, `Badge`, `Button`, `ButtonGroup`, `Card`, `Checkbox`, `Chip`, `Code`, `Divider`, `Drawer`, `Input`, `Link`, `Modal`, `Progress`, `Skeleton`, `Spinner`, `Switch`, `Textarea`, `Tooltip`, `useDisclosure` |
| `react-aria` | `react-aria-components` | `Button`, `Checkbox`, `Link`, `Separator`, `Switch`, and `TextField` with `Label` and `Input` |

Both codemods are for React only, because HeroUI, NextUI and React Aria Components are React libraries. There is no code of theirs to convert in Vue, Svelte, Solid, Angular, Remix or Web Components.

A component is converted in a file only when every use there keeps its meaning. Otherwise its import and all its uses stay as they were, and the output names the line and the reason: spread props, a prop without an equal in umstack, a handler that needs the press event, a namespace import, and so on. Both libraries can work side by side, so you can convert the rest step by step.

Before you merge the result:

- Load `@umstack/core/css` once. `library init` does this.
- Check screens where a component gets context from another file, for example a button that your own component places inside a `DialogTrigger`. The codemod reads one file at a time.
- Closed umstack dialogs keep their content in the page. HeroUI removes it. State inside a dialog therefore survives closing.
- Run your formatter, type check and tests.

`--write` stops when the repository has uncommitted changes, or when a file cannot be read.

## See what your applications use (`report`)

```sh
npx @umstack/cli report apps/web apps/admin
npx @umstack/cli report apps/web apps/admin --markdown
npx @umstack/cli report apps/web apps/admin --json
```

`report` counts umstack components and their props in JSX, Vue, Svelte, HTML and Angular templates, and lists the package versions of each application. `{...}` stands for props that are passed as one object. Files that could not be read are named, because they are not in the numbers.

It reads only the given folders, without files that Git ignores. Git and web addresses in `package.json` are not printed, since they can hold tokens.

## Add snippets to VS Code (`snippets`)

```sh
npx @umstack/cli snippets --write
```

This creates `.vscode/umstack.code-snippets`. Type `um-` in a JSX, Vue, Svelte, HTML or CSS file to see them. A later run updates the file, but only while nobody has changed it. Keep your own snippets in another file.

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

`--list` shows the migrations and `--only <name>` runs one. Migrations follow direct imports from the package, so they do not see an `Input` that your own module re-exports. No current migration affects Vue or Svelte files. Review the diff, then run your formatter, type check, and tests.

## License

MIT
