---
'@umstack/core': minor
'@umstack/web': minor
'@umstack/react': minor
'@umstack/remix': minor
'@umstack/vue': minor
'@umstack/svelte': minor
'@umstack/solid': minor
'@umstack/angular': minor
---

Add 12 form-basics components across `@umstack/core` and all seven framework adapters (`web`, `react`, `remix`, `vue`, `svelte`, `solid`, `angular`): `TagInput`, `RepeatableRows`, `CascadingSelect`, `PasswordField`, `ChoiceCards`, `SurveyGrid`, `Rating`, `UnitField`, `UkrainianNameField`, `AddressField`, `ConsentField`, and `SlugField`.

- `RepeatableRows` accepts your own content for each row (`renderRow`, the `row` slot in Vue, `#row` in Angular). Spread `repeatableControl(row, name)` on each control, and its value is copied, moved, reset, and submitted with the row.
- `UnitField` keeps numbers as exact decimal strings and reads the decimal mark of `locale`.
- `PasswordField` never writes the password to an attribute. The `um-value-change` event of `um-password-field` has no password in it, so read `value` from the element.
- `ConsentField` submits the version and the SHA-256 hash of the exact text only when the reader agreed to it.
