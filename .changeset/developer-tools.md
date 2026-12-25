---
"@umstack/cli": minor
"@umstack/oxlint-plugin": minor
---

Add developer tools.

- `library doctor` finds wrong versions, double packages and missing styles.
- `library init` adds the shared styles and a theme with your color to a project.
- `library codemod heroui` and `library codemod react-aria` convert components to `@umstack/react`. Code that cannot keep its meaning stays unchanged and is listed.
- `library report` shows which application uses which component, prop and version.
- `library snippets` adds snippets to VS Code.
- New lint rules: `no-raw-colors`, `no-nested-interactive` and `no-deprecated-props`. The first and the last only warn in the recommended config.
