# ESLint plugin for umstack mistakes TypeScript accepts

Date: 2026-12-24

## Decision

Add `@umstack/eslint-plugin`, an eleventh public package, with seven rules and a `recommended` flat
config that turns on all of them as errors. The rules cover JSX for React, Remix 3 and Solid 2.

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
- **Other linters.** The same bundle ran in Oxlint 1.99 with the same findings. Its plugin support is alpha, so
  this is documented as tried, not supported by tests.
- **Vue, Svelte and Angular** need other parsers and rule code. They are left out.

The plugin joins the lockstep version. The build, export check, packing and publish scripts find packages in
`packages/*`, so they needed no change. The publish rehearsal now installs `eslint` for the plugin's types and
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
- ESLint 10.17 runs in the tests. ESLint 9 and Oxlint 1.99 were run once by hand on two sample files; each reported the
  same seven findings.
- Not checked: a real application, because no project uses `@umstack/*` with ESLint yet. The playground JSX mostly
  spreads props or uses native elements, so passing there is weak evidence about false alarms.
