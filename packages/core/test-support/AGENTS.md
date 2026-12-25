# Agent instructions for `packages/core/test-support/`

Read [core package instructions](../AGENTS.md) first. This directory holds framework-agnostic Vitest contract suites imported directly by the seven UI adapters to enforce identical observable behavior across frameworks.

## Contract suites and pattern to copy

- Copy `pagination-contract.ts` or `snippet-contract.ts` for the standard harness shape: export a `<feature>Contract(adapter, mount)` function where `mount(props)` returns `{ container, update, flush, destroy }`.
- Existing contracts: `pagination-contract.ts`, `checkbox-group-contract.ts`, `color-picker-contract.ts`, `signature-pad-contract.ts`, `phone-field-contract.ts`, `money-field-contract.ts`, `masked-input-contract.ts`, `date-collection-contract.ts`, `application-components-contract.ts`, `layout-components-contract.ts`, `hooks-contract.ts`, `media-query-contract.ts`, `snippet-contract.ts`, `command-palette-contract.ts`, `tree-view-contract.ts`, `tree-select-contract.ts`, `carousel-contract.ts`, `diff-viewer-contract.ts`, `file-viewer-contract.ts`, `chart-contract.ts`, `chart-bars-contract.ts`, `transfer-list-contract.ts`, `product-tour-contract.ts`, `kanban-contract.ts`, `small-chart-contract.ts`, `chat-message-contract.ts`, `dialog-command-contract.ts` (`commandfor` buttons, also for queued and non-modal dialogs), `overlay-lifecycle-contract.ts` (dialog queue, Escape order, non-blocking and movable dialogs), `overlays-contract.ts` (the ten parts that core draws, with every text in Ukrainian), `overlays-server-contract.ts` (their server HTML), `qr-code-contract.ts`, `image-gallery-contract.ts`, `image-compare-contract.ts`, `audio-player-contract.ts`, `video-player-contract.ts`, `media-server-contract.ts` (server HTML of the media viewers), `interaction-hooks-contract.ts`, `direction-contract.ts` (right-to-left keys and scrolling), and `accordion-disabled.ts`.

`media-stubs.ts` gives jsdom playback and modal dialogs for tests that need them. `../src/__tests__/support/` has a native `<dialog>` with real Escape order (`native-dialog.ts`), fingers and pointers (`pointer.ts`), and promises a test settles itself (`deferred.ts`).

## Rules and traps

- **Workspace-internal only:** `test-support/` is not exported in `packages/core/package.json` or built into `packages/core/dist/`. Adapters import it via relative paths during Vitest runs and typechecking.
- **Stay strictly framework-agnostic:** Import only `vitest` and `../src/*.js` types/helpers. Never import React, Vue, Svelte, Solid, Angular, or Remix APIs here.
- **Multi-adapter blast radius:** Editing an existing contract changes assertions for every adapter that calls it. Run all affected adapter test suites (and rebuild `@umstack/angular` before running its tests, since Angular tests `dist/`).
- **Deterministic DOM cleanup:** Always call `await view?.destroy()` and clear `document.body.replaceChildren()` in `afterEach`. Use microtask flushes or scoped fake timers — never real `setTimeout` or `requestAnimationFrame` sleeps.
- **TypeScript relative specifiers:** Use `.js` extensions on imports from `../src/*.js` so every adapter's `tsconfig` resolves them cleanly.

## Verification

After adding or changing a contract, run the affected adapters or the full suite:

```sh
pnpm typecheck
pnpm test
```
