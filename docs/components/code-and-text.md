# Code and text viewers

JsonViewer, LogViewer, CodeBlock, MarkdownViewer, FormulaViewer, and ExpandableText are exported by all seven adapters under the `json-viewer`, `log-viewer`, `code-block`, `markdown-viewer`, `formula-viewer`, and `expandable-text` subpaths. Angular uses `Um…` class names; Web Components use `um-…` elements.

All six treat their text as untrusted. Core describes the content as plain data (`src/view.ts`) and builds it with `createElement` and text nodes, so no input can become HTML. None of them adds a dependency.

## Server rendering

The content is in the server HTML of Remix, React, Vue, Svelte, and Angular. The browser keeps the same elements when it connects, and later updates change only what differs, so focus, text selection, and scroll position stay.

- **Web Components:** put the text inside the element. It is readable before scripts run, and moves to the attribute afterwards. An attribute or property wins over it. Load `@umstack/web` as a module, which runs after the page is parsed.
- **Solid:** the source renders on a server, but the published `@umstack/solid` build contains browser code only, as for every component of that package.
- A server does not know where lines break or whether find-in-page can open hidden text. ExpandableText with `lines` estimates 80 characters per line until the browser measures it.

## JsonViewer

- `source` takes JSON text. Numbers and the order of keys are shown as written, so `12345678901234567890` keeps its last digits, and copying gives the text back unchanged. A repeated key shows its last value, as in `JSON.parse`. A mistake shows a message.
- `value` takes any JavaScript value. Cycles, `BigInt`, and functions are shown safely. Pass a new object when the data changes.
- At most `maxNodes` entries (10,000) are in the tree, the outer levels first, and at most 256 levels. A visible note says when something is left out. Only open entries are in the page.
- The tree has one tab stop. Arrow keys follow the text direction. Home, End, `*`, Enter, Space, and typing the start of a key work as in the ARIA tree pattern. Keys with Ctrl, Alt, or Command stay with the browser.
- Search opens every entry with a match and closes them again afterwards. This does not change `expandedPaths`.

## LogViewer

- `entries` or `text`. Give entries an `id` when you remove old ones. Rows then keep their elements, line numbers, and open details.
- `text` reads a time and a level at the start of a line: `[WARN]`, `warn:`, or `WARN`. `TRACE` counts as debug, `NOTICE` as info, and `FATAL`, `CRITICAL`, and `PANIC` as error. Other lines are info. Added text is read without reading the old lines again.
- Every level has a written label. Color only supports it.
- Following stops when the reader scrolls up, and starts again when the reader scrolls back to the end. After the Follow button stopped it, only a button starts it again.
- New lines are not read aloud one by one. While following is paused, a status says once that there are new lines, and the button shows how many.
- Every shown line is in the page; there is no virtualization. Keep the last 5,000 to 10,000 entries in your state.

## CodeBlock

- Languages: JavaScript and TypeScript, JSON, HTML and XML, CSS, Python, Bash, SQL, YAML, and Markdown. Other names show plain text. Coloring is by simple rules, not by a full parser, and never changes the text.
- Line numbers cannot be selected, are hidden from screen readers, and are not copied. A marked line starts with the hidden words "Marked line:" (`labels.markedLine`).
- One line ending at the end is not shown as an empty line. The copy button copies `code` exactly.

## MarkdownViewer

`parseMarkdown()` follows CommonMark 0.31.2 and adds tables, task lists, and `~~strikethrough~~` from GitHub Flavored Markdown. It is **not** strict CommonMark: 570 of the 652 official examples give the official result. The other 82 differ on purpose:

| Not supported | What is shown |
| --- | --- |
| HTML, inline or as a block | The source text (72 examples) |
| Links with other schemes than `http`, `https`, `mailto`, and `tel` | Text (4) |
| Links without an address | Text (5) |
| Rare entity names such as `&ClockwiseContourIntegral;` | The name as written (1). Common names and all numeric entities work. |

Bare web addresses stay text; write `<https://example.com>`. Footnotes, math, and front matter are not supported either; use FormulaViewer for math.

- Addresses are checked after entities and hidden characters are decoded, so `java&#x09;script:` is not a link. `data:` images are not shown. Images load with `referrerpolicy="no-referrer"`; set `allowImages={false}` when readers must not contact other servers.
- Headings get no `id`, because the text must not choose ids of your page. Links such as `[text](#heading)` inside the document still work.
- Text above `maxLength` (500,000 characters) shows a message instead. Parsing time grows with the length of the text, also for hostile input.

## FormulaViewer

It reads a part of LaTeX math and shows native MathML. A formula with a mistake or another command is never shown in part: the reader gets a message and the source text.

| Kind | Commands |
| --- | --- |
| Structure | `^`, `_`, `'`, `\frac`, `\dfrac`, `\tfrac`, `\binom`, `\sqrt[n]{}`, `\left … \right`, `\text` |
| Tables | `matrix`, `pmatrix`, `bmatrix`, `Bmatrix`, `vmatrix`, `Vmatrix`, `cases` |
| Large operators | `\sum`, `\prod`, `\int`, `\iint`, `\oint`, `\bigcup`, `\bigcap`, `\lim` |
| Letters | Greek letters, `\ell`, `\hbar`, `\mathrm`, `\operatorname`, `\mathbf`, `\mathit`, `\mathbb`, `\mathcal` |
| Accents | `\hat`, `\bar`, `\vec`, `\tilde`, `\dot`, `\ddot`, `\overline`, `\widehat`, `\underline` |
| Functions | `\sin`, `\cos`, `\tan`, `\cot`, `\sec`, `\csc`, their `arc` forms for sin, cos, and tan, `\sinh`, `\cosh`, `\tanh`, `\log`, `\ln`, `\exp`, `\det`, `\dim`, `\gcd`, `\max`, `\min`, `\sup`, `\inf`, `\arg`, `\mod`, `\Pr` |
| Relations | `\neq`, `\le`, `\ge`, `\ll`, `\gg`, `\approx`, `\equiv`, `\sim`, `\simeq`, `\cong`, `\propto`, `\mid`, `\perp`, `\parallel` |
| Signs | `\pm`, `\mp`, `\times`, `\div`, `\cdot`, `\ast`, `\star`, `\circ`, `\bullet`, `\oplus`, `\otimes`, `\infty`, `\partial`, `\nabla`, `\angle`, `\triangle`, `\degree`, `\prime` |
| Sets and logic | `\in`, `\notin`, `\subset`, `\subseteq`, `\supset`, `\supseteq`, `\cup`, `\cap`, `\setminus`, `\emptyset`, `\forall`, `\exists`, `\neg`, `\land`, `\lor` |
| Arrows | `\to`, `\rightarrow`, `\leftarrow`, `\leftrightarrow`, `\Rightarrow`, `\Leftarrow`, `\Leftrightarrow`, `\implies`, `\iff`, `\mapsto` |
| Dots | `\ldots`, `\cdots`, `\vdots`, `\ddots`, `\dots` |
| Spaces | `\,` `\:` `\;` `\!` `~` `\quad` `\qquad` |

Not supported: `align`, `aligned`, `array`, `\newcommand` and other macros, `\color`, `\href`, `\label`, chemistry, and units.

The formula gets an English spoken name. Set `label` in other languages.

## ExpandableText

- `lines` limits the visible lines with CSS; `maxChars` cuts at the end of a word and never inside a character of several parts, such as a family emoji.
- The whole text is always in the page. Search engines read it, and find-in-page opens it: hidden text uses `hidden="until-found"` where the browser supports it, and clipped lines open when the browser scrolls to a match. In other browsers, find-in-page does not see the part after `maxChars`.
- Screen readers get the visible part with `maxChars`, and the whole text with `lines`.
- Focus stays on the button. Closing a long text scrolls the button back into view.
