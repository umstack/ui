# Code and text components (items 544-549)

## Decision

JsonViewer, LogViewer, CodeBlock, MarkdownViewer, FormulaViewer, and ExpandableText live in `@umstack/core`, and all seven adapters bind them. The [contract](../components/code-and-text.md) describes the behavior and its limits.

Core describes the content of each component as plain data (`packages/core/src/view.ts`). An adapter prints this data on a server. In the browser, one controller per component takes the markup over and changes only what differs.

**Later on the same day:** the diagrams, tables, and schedules moved to `view.ts` too. See [one view module](2026-12-25-umstack-250-ideas.md#one-view-module-instead-of-three-done).

## Reasoning and boundaries

- **Content from core, not from seven templates.** The content is large and the same everywhere. The first version built it in the browser only, so server HTML was empty, and it rebuilt everything on each update, which lost focus, selection, and scroll position. Plain data gives one source for the server and the browser.
- **Own parsers.** The repository adds no runtime dependency without need, and all three parsers return data, never HTML, so the result cannot contain markup from the input.
  - *Markdown:* `marked` and `markdown-it` return HTML and need a sanitizer. `micromark` and `mdast` would add many packages. The own parser runs all 652 official CommonMark 0.31.2 examples in its tests: 570 match, and 82 differ for a listed reason, mostly because HTML stays text. If full CommonMark, footnotes, or plugins become necessary, use a library instead of extending this one.
  - *Formulas:* KaTeX needs its own fonts and styles, and MathJax is larger. The own parser reads a documented part of LaTeX and shows the source text of everything else. It never shows a part of a formula, because that could say something else.
  - *Code:* simple rules per language. They color, but do not understand, the code.
- **Hostile input.** Parsing time grows with the length of the input. Tests run about 70 patterns that made the first version freeze. Links allow only `http`, `https`, `mailto`, and `tel`, after decoding.
- **Heading ids** are not in the page, because untrusted text could take an id that the page uses. Links to headings inside the document work without them.
- **ExpandableText keeps the whole text in the page**, so that search engines and find-in-page get it.
- **Line numbers of a log** stay with their lines when old entries are removed. Otherwise every row changes with each new line.
- Not included: virtualization of long logs and trees, editing, and more languages or LaTeX environments.
- The published `@umstack/solid` build has browser code only, as recorded for [charts](2026-12-24-charts.md).

## Verification

- The shared contracts run in all adapters. `code-and-text-server-contract.ts` checks server HTML and connecting to it in Remix, React, Vue, and Svelte. An Angular test checks the content on the server platform.
- One-off checks: Angular 22 with `@angular/platform-server` and hydration, and the Solid source compiled for a server. Both kept every element and the same markup.
- 1,000,000 characters of each hostile Markdown pattern take under 1 second on a quiet computer.
- Not run: browser, E2E, and visual checks, which were not authorized. Line clamping, find-in-page, the look of MathML, and scrolling of a followed log need one. The six visual scenes have no committed images yet.
