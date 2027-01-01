---
"@umstack/cli": minor
---

**Breaking:** `library add` now writes `counter` and `toggle` for the framework in your `package.json`: Web Components, React, Remix, Vue, Svelte, Solid or Angular. Before, it always wrote the Remix version. When `package.json` is missing, or names no framework or more than one, `add` stops; pass the new `--framework <name>`, for example `--framework remix`. `library list` shows the frameworks of each component.
