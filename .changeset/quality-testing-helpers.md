---
"@umstack/core": minor
"@umstack/react": patch
---

Add framework-agnostic application test helpers under `@umstack/core/testing` (`chooseInSelect`, `pickDate`, `chooseInAutocomplete`, `selectTab`, `toggleCheckbox`, `toggleSwitch`, `chooseRadio`, `chooseMenuItem`, dialog, field, form, and toast helpers) working across all seven adapters, and fix stale view memoization in React `CommandPalette`, `ProductTour`, and `FeatureHint` when compiled with React Compiler.
