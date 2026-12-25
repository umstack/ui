# Diff Viewer

DiffViewer is exported under the `diff-viewer` subpath and from the root of all seven adapters. Angular uses `UmDiffViewer`; Web Components use `um-diff-viewer`. It compares two plain texts and never parses them as HTML.

Adapters render one named, empty `section`. Core's `DiffViewerController` fills it with a native table, buttons, and a status line, so the result is the same everywhere.

## Texts and result

`oldText` and `newText` are strings. In Web Components, set them as properties; the `old-text` and `new-text` attributes suit short texts.

| Framework | View change | Result |
| --- | --- | --- |
| Web | `um-view-change` with `detail.view` | `um-compare` with the result in `detail` |
| Remix, React, Solid, Svelte | `onViewChange(view)` | `onCompare(result)` |
| Vue | `v-model:view`, plus `viewChange` | `compare` |
| Angular | `[(view)]` or `(viewChange)` | `(compare)` |

The result is `{ status: 'compared', changes, removed, added }` or `{ status: 'too-long', limit }`. `changes` counts blocks of neighbouring changed lines; the other two count lines.

- Line endings do not count as changes, and neither does the encoding of a letter, such as `й` written as one character or as two.
- Every other character counts, including spaces and the kind of apostrophe.
- A final line break counts as one more empty line.
- Changed words are marked only when two lines have at least about a third of their words in common. Otherwise the whole line is marked.
- Words follow Unicode letters, so Ukrainian words and apostrophes (`об'єкт`, `п’ять`) stay whole.

`compareTexts()` and `compareWords()` from `@umstack/core` give the same result without a page. `compareTexts()` runs to the end at once; use `compareTextsInSteps()` to pause between steps.

## View and folding

`view` makes the parent own the view, which then has to accept each request. Without it the viewer owns the view and starts with `defaultView`. Without both, it starts in one column when it is narrower than 640 pixels, and side by side otherwise. That choice is made once, not on every resize.

`context` is the number of unchanged lines shown around each change. Longer unchanged parts fold behind a button. `context={Infinity}` never folds.

Next and Previous go round at both ends. New texts reset the position, the folds, and the part.

## Long texts

| Limit | What happens |
| --- | --- |
| More than 1,000,000 characters in either text | Nothing is compared. A message explains the limit and `onCompare` reports `too-long`. `maxLength` changes it. |
| More than 300 rows, or 50,000 characters of rows | The rows are divided into parts with Previous part and Next part buttons. One part is in the page at a time. Next change opens the right part. |
| A line above 5,000 characters | It is marked as a whole, not word by word. |
| More than 400 edits between two lines that occur only once in both texts | The result stays correct, but may mark more lines than necessary. |

The comparison runs in slices of about 10 ms with a pause between them, so the page keeps responding. The viewer shows "Comparing…", or the previous result, until it finishes. New texts cancel a comparison that is out of date.

The browser's own page search finds only the rows in the page, not folded lines or other parts.

## Accessibility

- Changed lines carry a visible − or + sign. Removed words are struck through and added words are underlined. Color only supports this.
- Screen readers hear "Removed line:" or "Added line:" before a line, and "removed:" and "end of removed text" around changed words. Support for announcing `del` and `ins` alone is poor. These words cannot be selected or copied, and neither can line numbers.
- Focus stays on Next and Previous. A polite status reads the position and up to 200 characters of the old and new text, starting near the first changed word. If an update removes the focused button, focus moves to the scrollable area.
- The current change has `aria-current` on its first row, a bar at its edge, and bold line numbers.
- The scrollable area can be focused, so arrow keys scroll it.
- A result that arrives after the first one is announced once texts stop changing for a second.
- `label` names the viewer and the table. `labels` replaces every built-in string; its functions receive the counts, so languages with several plural forms work.
- Set `textLang` when the texts are not in the language of the labels. Do not use `lang` for this, because it would also apply to the buttons.
- Changed spaces are read as a number of spaces. How other changed symbols are read depends on the punctuation setting of the screen reader.

## Styling

| Property | Default |
| --- | --- |
| `--diff-viewer-max-block-size` | `32rem` |
| `--diff-viewer-font-family` | `inherit`; set a monospace font for code |

In Web Components, target `.my-class > .diff-viewer`, because the class is on the host. Every line keeps its own text direction.

## Server rendering

The server renders the named region without rows, and the comparison appears after hydration. Render the texts yourself when they must be readable without JavaScript.

## Verification boundary

`packages/core/test-support/diff-viewer-contract.ts` runs against every adapter in jsdom. It does not prove layout, scrolling, contrast on screen, or screen-reader output.
