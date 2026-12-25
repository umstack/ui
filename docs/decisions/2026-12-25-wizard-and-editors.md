# Wizard and editors (items 517-519, 533)

Date: 2026-12-25

## Decision

Implement the four components in the `wizard-and-editors` group across `@umstack/core` and all seven adapters (`web`, `react`, `remix`, `vue`, `svelte`, `solid`, `angular`), each with its own subpath export, CSS file, shared contract suite, playground demos in English and Ukrainian, visual scenes, and Playwright E2E spec:

1. **`TextEditor` (item 517)** — Zero-dependency small rich-text editor (`bold`, `italic`, `bulletList`, `orderedList`, validated inline `link`, `undo`, `redo`, `clearFormat`).
   - **Zero runtime dependency & bundle isolation:** Pure TypeScript allowlist HTML parser/sanitizer (`packages/core/src/text-editor-html.ts`) and DOM/Range editing controller (`packages/core/src/text-editor.ts`) with no top-level side effects. Importing `@umstack/core` or any other component pulls 0 bytes of editor code or CSS.
   - **Safe HTML paste & URL validation:** Untrusted HTML never touches `innerHTML`. Scripts, styles, iframes, SVGs, event handlers, and inline styles are stripped; only `http:`, `https:`, `mailto:`, `tel:`, and safe relative URLs are accepted (rejecting `javascript:`, `vbscript:`, `data:`, `//`, and entity/control-char obfuscations).
   - **Ukrainian input & IME composition:** Tracks `compositionstart`/`compositionend` and `event.isComposing` so active IME input is never clobbered. Keyboard shortcuts inspect physical `event.code` (`KeyB`, `KeyI`, `KeyK`, `KeyZ`, `KeyY`, `Digit7`, `Digit8`) alongside `event.key` so Ukrainian keyboard layouts trigger the same shortcuts.
   - **Keyboard accessibility:** Roving-tabindex toolbar with `inlineArrowStep` RTL support, accessible inline link bar instead of `window.prompt()`, and non-trapping `Tab` inside the editor.

2. **`MarkdownEditor` (item 518)** — Native `<textarea>` editor with formatting toolbar, `write`/`preview`/`split` modes, and an XSS-safe live preview (`renderMarkdownToSafeHtml`). Raw HTML is escaped and link targets reuse `sanitizeEditorUrl`.

3. **`CodeField` (item 519)** — Native `<textarea spellcheck="false" dir="ltr">` with scroll-synced line-number gutter, per-line severity markers (`error`/`warning`/`info`), clickable + `F8`/`Shift+F8` jump-to-diagnostic list, and non-trapping `Tab` by default (when `indentWithTab` is opted in, `Escape` exits tab capture).

4. **`FormWizard` (item 533)** — Native `<form>` multi-step container matching `steps` metadata to projected `[data-wizard-step="<id>"]` panels across all seven adapters. Runs native HTML5 constraint validation together with `validateStep` and external `stepErrors`, marks failing steps with badges and a live alert summary, jumps to the first failing step on submit, and persists/recovers drafts via `draftKey`.

## Second-pass integration notes

Because all 27 umstack-250 groups run in parallel:
- **Draft storage in `FormWizard`:** Currently uses small private `localStorage` helpers (`readWizardDraft`, `writeWizardDraft`, `removeWizardDraft`) inside `packages/core/src/form-wizard.ts`. After the `state-hooks` group (items 619-620) merges, these private helpers can be aligned with the shared draft/unsaved-changes primitives.
- **Markdown preview renderer in `MarkdownEditor`:** Currently uses a small private XSS-safe renderer (`renderMarkdownToSafeHtml`) inside `packages/core/src/markdown-editor.ts`. After the `code-and-text` group (item 547, Safe Markdown viewer) merges, `MarkdownEditor` can share its safe renderer if desired.

## Verification limits

- Unit tests, cross-adapter contract suites, SSR tests, typechecks, package builds, export checks, direction checks, lint, and unused checks run in Node/jsdom.
- Visual scenes (`playground/visual/scenes/{text-editor,markdown-editor,code-field,form-wizard}.tsx`) and Playwright specs (`e2e/wizard-and-editors.spec.ts`) were authored but **not** executed in Chromium (browser/visual runs are deferred pending owner approval).
