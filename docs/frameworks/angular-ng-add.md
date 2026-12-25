# Angular `ng add @umstack/angular`

Source: [packages/angular/schematics/](../../packages/angular/schematics/). `pnpm build:examples ng-add` creates a workspace with two applications with the Angular 22.3 CLI, runs the command twice and builds the result.

```sh
ng add @umstack/angular
```

The package is not on npm yet. Until then, install the two packed files with `npm install` first, then run the command. `ng add` with a path to a file does not work: the CLI cannot read its details.

## What it changes

1. `package.json`: adds `@umstack/core` in the version of `@umstack/angular`.
2. `angular.json`: puts `node_modules/@umstack/core/dist/index.css` first in `styles` of the build target, so your own styles win. A Karma test target gets it too. The newer unit-test target takes its styles from the build target.
3. With `--theme light` or `--theme dark`: sets `data-theme` on `<html>` in the `index.html` of the project.

A second run changes nothing. Your components and `app.config.ts` stay as they are. Import components one by one, for example `UmButton` from `@umstack/angular/button`.

## Options

| Option | Default | Purpose |
| --- | --- | --- |
| `--project <name>` | the application of the current folder, or the only one | Which application to change. With several applications, the command stops and lists them when it cannot tell. |
| `--theme system\|light\|dark` | `system` | `system` leaves `index.html` alone. |
| `--skip-css` | off | Leaves `angular.json` alone. |
| `--skip-package-json` | off | Leaves `package.json` alone. |
| `--skip-install` | off | Does not run the package manager. |

## When it stops

The command changes nothing and explains why when the project does not exist, is a library, or has no build target, and when `angular.json` has comments. In the last case, use `--skip-css` and add the stylesheet yourself.
