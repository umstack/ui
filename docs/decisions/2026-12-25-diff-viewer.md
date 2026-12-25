# Add a text difference viewer to every adapter

## Decision

Core owns the comparison (`packages/core/src/text-diff.ts`), the behavior and rows (`diff-viewer.ts`), and the styles (`css/diff-viewer.css`). Each adapter renders one named `section` and binds `DiffViewerController` to its lifecycle. The [contract](../components/diff-viewer.md) describes the behavior and its limits.

The request is item 344 in the owner's list: two texts side by side or in one column, changed words marked inside a line, unchanged parts folded, buttons for the next and previous change, clear without color and to a screen reader, Ukrainian text, and long documents without freezing the page. The choices below were made during implementation.

## Reasoning and boundaries

- **No new dependency.** The needed part of a diff library is small, and the available ones run to the end in one go. Ours yields between steps, so the page can respond.
- **Unique lines first, shortest edit second.** Lines that occur once in both texts anchor the comparison (patience diff). Myers' algorithm fills the gaps, with a limit of 400 edits per gap. Without that limit, hostile texts take quadratic time.
- **Slices instead of a worker.** A worker needs a separate file that every consumer's bundler has to handle, and a content security policy can block it. In Node on a busy Mac, 1,000,000 characters per side took under 0.2 s of processor time for edited prose, unrelated prose, three repeated lines, and only line breaks. The longest single step took 16 ms.
- **Parts instead of virtual scrolling.** Virtual rows break page search, selection, and screen-reader table navigation. A part of at most 300 rows is a normal table.
- **A limit of 1,000,000 characters per text**, checked first. Above it the viewer explains instead of showing half a result.
- **The controller creates the rows.** Seven renderers would otherwise each need to patch thousands of keyed rows. The cost is that server markup has no rows.
- **Regular expression instead of `Intl.Segmenter`.** It gives the same words in every browser and is fast enough for each part. Scripts without spaces are compared letter by letter.
- **A native table.** Rows connect the old and new line, and line numbers have headings. There is no WAI-ARIA pattern for a comparison. The signs, hidden words, and `del` and `ins` follow [WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html) and MDN's advice for [`del`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/del#accessibility).
- **`oldText` and `newText`, not `before` and `after`.** Every DOM element already has `before()` and `after()` methods, which a custom element must not replace.
- **Next and Previous go round.** Stopping at the ends would need disabled buttons, which lose focus or say nothing.
- **Left out:** merging, editing, comments on lines, syntax colors, HTML comparison, and moved-block detection.

## Verification

- The workspace build with its export check, every type check, all package test suites, the script tests, the reading-direction check, and the playground build pass on the merged base.
- The shared contract runs in all seven adapters. Core tests rebuild both texts from 400 random comparisons and cover hostile long input, Ukrainian words, slices, cancelled comparisons, parts, and focus.
- A read-only accessibility review found ten defects, such as focus lost on updates and a change late in a long line that was never read. All are fixed. The behavior fixes have tests; the style fixes do not.
- No browser run was authorized. Layout, scrolling, sticky headings, touch, dark theme, forced colors, right-to-left rendering, and screen readers are unverified.
- The visual scene `playground/visual/scenes/diff-viewer.tsx` has no committed image yet, so the visual regression job fails until someone runs `pnpm test:visual --update -g diff-viewer` and reviews the result.
