---
"@umstack/cli": minor
"@umstack/oxlint-plugin": minor
---

Add developer tooling across `@umstack/cli` and `@umstack/oxlint-plugin`:

- `@umstack/cli`: add `doctor` (version alignment, peer checks, duplicate packages, missing styles), `init` (dry-run-first style and theme setup), `codemod heroui` and `codemod react-aria` (idempotent AST migrations with manual reports), `report` (component, prop, and version usage across apps), and `snippets` (VS Code autocomplete snippets generated from source).
- `@umstack/oxlint-plugin`: add `@umstack/no-raw-colors`, `@umstack/no-nested-interactive`, and `@umstack/no-deprecated-props` (with quick fixes), backed by build-time workspace component and token discovery.
