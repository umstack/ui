# Wizard and editors (items 517-519, 533)

Date: 2026-12-25

## Decision

`TextEditor`, `MarkdownEditor`, `CodeField`, and `FormWizard` live in `@umstack/core` and all seven adapters. Each has its own subpath and stylesheet, and no new dependency. Contracts for application authors: [editors](../components/editors.md) and [form wizard](../components/form-wizard.md).

### TextEditor (517)

- The document is a flat list of blocks (list path, quote, runs of text with marks). Every edit that the browser cannot be trusted with, such as formatting, Enter, paste, drop, and undo, is a pure function on that list. The browser only types and deletes.
- Reason: the first version edited DOM ranges. That broke paragraphs apart when a selection covered several of them, and lost the caret after each command.
- HTML never goes into the page before it was parsed by the allowlist parser. The parser runs without a DOM, so the server cleans in the same way.
- **The application still has to clean HTML on its server.** The editor protects the person who edits, not the people who read.
- A shortcut follows the letter of the layout. Only a layout without Latin letters falls back to the physical key.

### MarkdownEditor (518) and CodeField (519)

- Both are native textareas. Buttons edit them in a way that keeps the browser's own undo.
- `CodeField` draws all line numbers as one text and adds an element only for a line with a problem. One element for each line took too long with 5,000 lines.

### FormWizard (533)

- Next and Submit are submit buttons of one native form, so Enter works and `action` gives a normal submit.
- The fields in the page are the truth. Values are written into them only when the owner, a draft, or a reset changed them.
- Errors of the server (`stepErrors`) and `errorMessage` of the editors are shown but never block a submit. This is the rule of the other fields.
- A draft expires after 7 days and never holds passwords, codes, card data, or files. Reason: `localStorage` is readable by every script of the site and by the next person at a shared computer.

## Second pass

- **Markdown:** `renderMarkdownToSafeHtml` in `packages/core/src/markdown-editor.ts` repeats the parser of the `code-and-text` group (item 547) in `packages/core/src/markdown.ts`. Keep `parseMarkdown`, draw its blocks in the preview with `renderView` (`packages/core/src/view.ts`), and delete this renderer. Check first that the parser keeps task lists. `sanitizeEditorUrl` and `sanitizeMarkdownUrl` have to become one function, too.
- **Drafts:** `packages/core/src/form-wizard.ts` stores drafts itself. When the `state-hooks` group (items 619-620) is in, move the storage there, and keep the exclusions, the expiry, and the rule that an offered draft is not overwritten.

## Verification limits

Unit, contract, and server rendering tests run in Node and jsdom, which has no editing engine and no layout. `e2e/wizard-and-editors.spec.ts` and the visual scenes cover typing, Enter and Backspace, lists in lists, native undo, paste, drop, scrolling, and Enter in the wizard. They were written but not run.
