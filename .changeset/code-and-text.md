---
"@umstack/core": minor
"@umstack/web": minor
"@umstack/remix": minor
"@umstack/react": minor
"@umstack/vue": minor
"@umstack/svelte": minor
"@umstack/solid": minor
"@umstack/angular": minor
"@umstack/mcp": minor
---

Add six components for code and text to all seven adapters. All of them treat their text as untrusted, and their content is in the server HTML:

- `JsonViewer` shows JSON as a tree with search and keeps long numbers as written.
- `LogViewer` filters by level and text, and follows the end until the reader scrolls up.
- `CodeBlock` shows colored code with line numbers and marked lines.
- `MarkdownViewer` shows Markdown by the CommonMark rules, with tables and task lists. HTML stays text.
- `FormulaViewer` shows a part of LaTeX math as native MathML, and the source text of everything else.
- `ExpandableText` shortens long text behind a "Show more" button. Find-in-page still finds all of it.

`@umstack/core` also exports `parseMarkdown`, `sanitizeMarkdownUrl`, `highlightCode`, `parseLineRange`, `parseFormula`, `renderView`, `firstView`, and a controller for each component. [Code and text viewers](https://github.com/andrew-shpak/umstack/blob/main/docs/components/code-and-text.md) lists the supported Markdown and LaTeX, and the limits.
