---
"@umstack/core": minor
"@umstack/web": minor
"@umstack/react": minor
"@umstack/remix": minor
"@umstack/vue": minor
"@umstack/svelte": minor
"@umstack/solid": minor
"@umstack/angular": minor
"@umstack/mcp": minor
---

Add `TextEditor`, `MarkdownEditor`, `CodeField`, and `FormWizard` across `@umstack/core` and all seven adapters, each with its own subpath export and CSS file.

The editors clean what they show. Clean submitted HTML again on your server. Drafts of `FormWizard` expire after 7 days and never hold passwords, codes, card data, or files.
