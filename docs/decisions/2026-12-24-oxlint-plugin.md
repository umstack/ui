# Oxlint plugin for umstack mistakes TypeScript accepts

Date: 2026-12-24

## Decision

Add `@umstack/oxlint-plugin`, an eleventh public package, with seven rules and a `recommended.json` config
that turns on all of them as errors. The rules cover JSX for React, Remix 3 and Solid 2.

**No ESLint.** The first version was an ESLint plugin. The owner then said: "you should not use eslint, switch
every where to rest alternatives", read as Rust alternatives. umsystem-ui made the same choice (Oxlint and
Oxfmt). The ESLint package was never published, so it was replaced, not deprecated. Nothing else in this
repository used ESLint.

| Rule | Evidence |
| --- | --- |
| `button-accessible-name` | `docs/components/accessibility.md`: icon-only actions need a name, and a tooltip is not one |
| `dialog-accessible-name` | Core names a dialog from one CSS class per type (`DialogController.label()`); `AlertDialogHeader` does not have it |
| `dialog-open-change` | `docs/components/dialogs.md`: `onOpenChange` is the request, `onClose` follows the close |
| `field-accessible-name` | `skills/umstack-components`: provide real labels for inputs |
| `form-submit-button` | `skills/umstack-remix`: `Button` defaults to `type="button"`, unlike a native button |
| `no-react-in-remix` | Root `AGENTS.md` and `skills/umstack-remix`: Remix 3 is not React |
| `remix-static-setup` | `docs/components/remix.md`: changing `setup` does not recreate a component |

## Reasoning and boundaries

- **Each rule was tested as a real mistake first.** Temporary tests confirmed that a React `Modal` with only
  `onClose` stays open after Escape and its close button, that `AlertDialogHeader` alone gives no name, that
  a default `Button` does not submit, and that a changed Remix `setup` is ignored unless a `key` changes.
  `tsc` accepted the React mistakes and the Remix `setup` one.
- **Silence over false alarms.** Spread props, unknown components and unknown expressions stop a report. The
  cost is missed mistakes, mostly in files that wrap umstack in their own components.
- **No automatic fixes.** Each repair changes what the application does. `dialog-open-change` and
  `form-submit-button` offer suggestions that the author applies.
- **Rejected rules.** TypeScript already reports setup-only props and `onClick` on the Remix `Button`. Wrapping
  `um-*` elements in an adapter is a rule for this repository, not for applications. A `disabled="false"` rule
  for `um-*` elements would mostly concern HTML files, which these rules do not read.
- **The rules are JavaScript, the linter is Rust.** Oxlint loads rules from other packages only through its
  JavaScript plugin API, which it marks as alpha. A rule in Rust would have to be accepted into Oxlint itself. If
  the alpha API changes, the rules and the `oxlint ^1.98.0` peer range need an update.
- **Biome was not tried.** Oxlint already ran these rules, and umsystem-ui has moved from Biome to Oxfmt.
- **Oxlint 1.98.0 is locked here** although 1.99.0 exists, because 1.99.0 was three days old.
- **Vue, Svelte and Angular** are left out. Oxlint plugins cannot read their templates. _Changed on 2027-01-01: the plugin
  reads them itself ([record](2027-01-01-lint-templates.md))._

The plugin joins the lockstep version. The build, export check, packing and publish scripts find packages in
`packages/*`, so they needed no change. The publish rehearsal now installs `oxlint` as the plugin's peer and
imports the plugin without a DOM.

`test/repository.test.ts` lints the playground, the generated component examples and the CLI templates, and
checks that every component named by a rule is still exported by the three adapters.

## Findings in this repository

- The playground, CLI templates and documented TSX examples have no findings.
- A one-time run over the React, Solid and Remix adapter sources and tests reported 34 unlabelled fields, all in
  Remix test fixtures. They are real but harmless there, and were left as they are.
- The Remix `Input`, `NumberInput` and `Textarea` do not accept `aria-label` or `aria-labelledby`, unlike their
  React and Solid versions. The rule therefore asks for `label` there. The adapter gap is not fixed by this change.

## Verification

- Plugin typecheck and 161 tests passed, with correct and incorrect code for each rule. MCP tests (16), workspace script
  tests (44), the component guide check, the peer check and the release dry run (11 packages) passed.
- The tests use Oxlint's own `RuleTester` and its command line, version 1.98.0. The packed plugin was also installed
  once in an empty project with Oxlint 1.99.0, where `.oxlintrc.json` and `oxlint.config.ts` both reported all seven
  mistakes in two sample files.
- The whole workspace built, with 1098 entry files verified. The publish rehearsal released all 11 packages to a local
  registry, installed them in an empty project, and passed its import and type checks.
- Not checked: the full workspace typecheck and test runs, browser tests, suggestions in an editor, and a real application, because no
  project uses `@umstack/*` with Oxlint yet. The playground JSX mostly spreads props or uses native elements, so passing there is weak evidence about false alarms.
