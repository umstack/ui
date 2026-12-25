# Code and text components (items 544-549)

Date: 2026-12-25

## Decision

Implement items 544-549 as six standalone components (`JsonViewer`, `LogViewer`, `CodeBlock`, `MarkdownViewer`, `FormulaViewer`, `ExpandableText`) backed by framework-independent core helpers and controllers in `@umstack/core`, exposed across all seven adapters (`web`, `react`, `vue`, `svelte`, `solid`, `angular`, `remix`) with zero new runtime dependencies.

## Shared helpers owned by this group

- `packages/core/src/highlight.ts`: zero-dependency, linear-time syntax tokenizer (`highlightCode`, `normalizeCodeLanguage`, `parseLineRange`) returning structured per-line tokens (`HighlightToken[][]`) for JavaScript/TypeScript, JSON, HTML/XML/SVG, CSS, Python, Bash, SQL, YAML, Markdown, and plain text. Never produces HTML strings.
- `packages/core/src/markdown.ts`: zero-dependency safe Markdown parser (`parseMarkdown`, `sanitizeMarkdownUrl`) returning a structured AST (`MarkdownDocument`) covering CommonMark/GFM headings, paragraphs, emphasis/strikethrough, inline code, fenced code blocks, blockquotes, lists, task lists, horizontal rules, and aligned tables.
- `packages/core/src/formula.ts`: zero-dependency LaTeX math-subset parser (`parseFormula`, `formulaToSpokenText`) producing a typed MathML AST and spoken description for assistive technology.

## Security model (untrusted input by default)

- **Zero `innerHTML`:** Every controller creates DOM elements via `document.createElement` / `document.createElementNS` and writes untrusted text exclusively through `textContent` / `document.createTextNode`.
- **Raw HTML neutralized:** `<script>`, `<img>`, `<svg>`, `<iframe>`, and inline `on*` event attributes in Markdown, code blocks, JSON keys/values, log lines, formulas, and expandable text are always rendered as literal plain text.
- **Strict URL sanitization:** `sanitizeMarkdownUrl` decodes HTML character references and strips ASCII control/zero-width characters before inspecting schemes, rejecting `javascript:`, `vbscript:`, `data:` (including `data:image/svg+xml`), `file:`, `blob:`, protocol-relative `//`, and backslash prefixes. Unsafe links degrade to plain text; unsafe images degrade to their `alt` text. External `http:`/`https:` links always receive `rel="noopener noreferrer"`.
- **DoS & safety limits:** Bounded length limits (`maxLength`), nesting depth limits (`maxDepth`), JSON node cap (`maxNodes`), cycle detection (`[Circular]`), and capped line-range expansion protect against malicious inputs. Unsafe TeX commands (`\href`, `\htmlClass`, `\style`) are explicitly blocked.

## Component design highlights

- **JsonViewer (544):** WAI-ARIA `role="tree"` / `role="treeitem"` with roving `tabindex`, RTL-aware `ArrowLeft`/`ArrowRight` via `inlineArrowStep`, `*` sibling expansion, `Home`/`End`, Ukrainian-aware search via `foldSearchText`, and safe malformed-JSON alerts.
- **LogViewer (545):** Multi-level toggle buttons with counts and text labels (never color alone), Ukrainian-aware search with safe `<mark>` text-node splitting, expandable row details, and follow-the-end tailing that pauses automatically on manual scroll-up and surfaces a "Jump to latest" action.
- **CodeBlock (546):** Built on `highlightCode` with LTR code viewport, non-selectable line numbers, `startLine`, `markedLines` (with screen-reader cue), and `CopyController` feedback.
- **MarkdownViewer (547):** Built on `parseMarkdown` and `highlightCode` with `headingOffset`, scrollable table regions, fenced code copy buttons, and clean disposal.
- **FormulaViewer (548):** Renders native MathML Core (`http://www.w3.org/1998/Math/MathML`) directly in the browser without KaTeX/MathJax bundles, with spoken `aria-label`, block/inline modes, optional TeX source toggle, and copy action.
- **ExpandableText (549):** Supports CSS `-webkit-line-clamp` + `ResizeObserver` (`observeElementSize`) overflow detection as well as deterministic word-boundary `maxChars` truncation, with focus-preserving native toggle button (`aria-expanded`, `aria-controls`).

## Boundaries and verification limits

- Existing components (`Code`, `Snippet`, `DiffViewer`, `FileViewer`) were preserved unchanged; none covered items 544-549.
- Browser E2E (`e2e/code-and-text.spec.ts`) and visual scenes (`playground/visual/scenes/*.tsx`) were written and typechecked, but Playwright and visual screenshot containers were **not** executed per workspace instructions until owner approval. Real browser layout, native MathML rendering geometry, and CSS line-clamp pixel overflow remain to be visually verified when browser runs are enabled.
