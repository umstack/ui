# Angular `ng add` Schematic (`@umstack/angular`)

Target versions reviewed on 2026-12-25: **Angular `22.3+`**, **`@umstack/angular`**.
Schematic source: [packages/angular/schematics/](../../packages/angular/schematics/).

## Command

Once `@umstack/angular` is published to your registry (or packed locally):

```sh
ng add @umstack/angular
```

With options:

```sh
ng add @umstack/angular --project=web --theme=dark
```

## What `ng add @umstack/angular` changes

1. Adds `@umstack/core` (matching `@umstack/angular`'s version) to `package.json` `dependencies` if missing.
2. Prepends `node_modules/@umstack/core/dist/index.css` to `architect.build.options.styles` (and `architect.test.options.styles` when present) in `angular.json`, skipping duplicates on repeated runs.
3. When `--theme=light` or `--theme=dark` is selected, sets `data-theme="..."` on `<html>` in the project's `index.html`.
4. Leaves existing standalone components, `app.config.ts`, and custom styles untouched. Import any standalone component directly from `@umstack/angular/<component>` — no `NgModule` or `CUSTOM_ELEMENTS_SCHEMA` is required.

## Options

| Flag | Values | Default | Description |
| --- | --- | --- | --- |
| `--project` | string | default / single app | Target Angular project in `angular.json`. |
| `--theme` | `system \| light \| dark` | `system` | Optional `data-theme` attribute on `<html>`. |
| `--skip-css` | boolean | `false` | Skip editing `angular.json` styles. |
| `--skip-package-json` | boolean | `false` | Skip adding `@umstack/core` to `package.json`. |
| `--skip-install` | boolean | `false` | Skip scheduling package installation. |
