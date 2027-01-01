# Lint rules for Vue, Svelte, Angular and Web Components

Date: 2027-01-01

## Decision

The owner asked for the lint plugin to cover the other adapters too, if possible. It is, so `@umstack/oxlint-plugin` now
checks all seven. This replaces "Vue, Svelte and Angular are left out" in the
[first record](2026-12-24-oxlint-plugin.md).

- **One plugin and one config.** Applications keep extending `recommended.json`; there is nothing new to install.
- **One version of each rule.** A template is turned into the nodes that the JSX rules already read. A rule that is fixed
  for React is fixed for all.
- **The compiler comes from the application.** The plugin reads the saved file and uses `vue`, `svelte` or
  `@angular/compiler` from there, so the syntax matches the version in use and the plugin stays without dependencies.
- **When something is missing, the plugin is silent.** No compiler or unfinished code means no findings.

## Why this way

Oxlint gives a plugin only the script of a `.vue` or `.svelte` file, and never opens `.html` files. Waiting for it would
leave four adapters without checks. A second tool such as ESLint was ruled out in the first record.

## Known limits

- Oxlint can mark only places in the script. The finding marks the import of the component, and the message names the line
  in the template. Inline Angular templates are marked exactly.
- Editors show a new finding after the file is saved.
- Templates get no suggestions or fixes, because these write JSX.
- Plain HTML files, Pug, and single-file components without a script are not checked.

## Evidence

`dialog-open-change` has its own reason in Vue, Svelte and Angular: with a one-way `open`, a dialog opens only once. This
was confirmed by running Modal in Vue and Svelte, and Modal, Drawer and AlertDialog in Angular. The examples of all guides, the CLI templates and the playground
give no findings (`test/repository.test.ts`).
