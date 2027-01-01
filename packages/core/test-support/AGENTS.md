# Agent instructions for `packages/core/test-support/`

Read [core package instructions](../AGENTS.md) first. This directory holds framework-agnostic Vitest contract suites imported directly by the seven UI adapters to enforce identical observable behavior across frameworks.

## Contract suites and pattern to copy

- Copy `pagination-contract.ts` or `snippet-contract.ts` for the standard harness shape: export a `<feature>Contract(adapter, mount)` function where `mount(props)` returns `{ container, update, flush, destroy }`.
- Existing contracts: `pagination-contract.ts`, `checkbox-group-contract.ts`, `color-picker-contract.ts`, `signature-pad-contract.ts`, `phone-field-contract.ts`, `money-field-contract.ts`, `masked-input-contract.ts`, `editable-text-contract.ts`, `date-collection-contract.ts`, `application-components-contract.ts`, `layout-components-contract.ts`, `hooks-contract.ts`, `state-hooks-contract.ts`, `media-query-contract.ts`, `snippet-contract.ts`, `command-palette-contract.ts`, `tree-view-contract.ts`, `tree-select-contract.ts`, `carousel-contract.ts`, `diff-viewer-contract.ts`, `file-viewer-contract.ts`, `text-editor-contract.ts`, `markdown-editor-contract.ts`, `code-field-contract.ts`, `form-wizard-contract.ts`, `chart-contract.ts`, `chart-bars-contract.ts`, `chart-shapes-contract.ts` (Histogram to LiveChart, InteractiveChart, zoom, export, and pause), `transfer-list-contract.ts`, `product-tour-contract.ts`, `kanban-contract.ts`, `small-chart-contract.ts`, `chat-message-contract.ts`, `small-display-contract.ts`, `dialog-command-contract.ts` (`commandfor` buttons, also for queued and non-modal dialogs), `overlay-lifecycle-contract.ts` (dialog queue, Escape order, non-blocking and movable dialogs), `overlays-contract.ts` (the ten parts that core draws, with every text in Ukrainian), `overlays-server-contract.ts` (their server HTML), `app-nav-extensions-contract.ts`, `app-frame-contracts.ts`, `tab-bar-contract.ts`, `toc-nav-progress-contracts.ts`, `switcher-megamenu-help-contracts.ts`, `qr-code-contract.ts`, `image-gallery-contract.ts`, `image-compare-contract.ts`, `audio-player-contract.ts`, `video-player-contract.ts`, `media-server-contract.ts` (server HTML of the media viewers), `interaction-hooks-contract.ts`, `org-chart-contract.ts`, `flow-diagram-contract.ts`, `comparison-table-contract.ts`, `pivot-table-contract.ts`, `comment-thread-contract.ts`, `activity-feed-contract.ts`, `seat-map-contract.ts`, `server-view-contract.ts` (server HTML and hydration of those seven), `json-viewer-contract.ts`, `log-viewer-contract.ts`, `code-block-contract.ts`, `markdown-viewer-contract.ts`, `formula-viewer-contract.ts`, `expandable-text-contract.ts`, `code-and-text-server-contract.ts` (server HTML and connecting to it), `event-calendar-contract.ts`, `timetable-contract.ts`, `agenda-list-contract.ts`, `gantt-chart-contract.ts`, `resource-planner-contract.ts`, `schedule-moves-contract.ts` (refused, accepted, and promised moves of all five schedules), `schedule-server-contract.ts` (server HTML and hydration in another time zone), `view-contract.ts` (all components on `view.ts`: server HTML equals the browser, the same elements, focus and typed text stay, markup in data stays text, under Trusted Types), `calendar-multi-contract.ts`, `month-picker-contract.ts`, `week-picker-contract.ts`, `date-picker-contract.ts` (the five adapters with a read-only field), `duration-field-contract.ts`, `working-hours-contract.ts`, `repeat-rule-contract.ts`, `camera-capture-contract.ts`, `voice-recorder-contract.ts`, `barcode-scanner-contract.ts`, `image-cropper-contract.ts`, `image-annotator-contract.ts` (all five use `media-fakes.ts` for streams, pictures, a canvas, and `formdata`), `localized-page-contract.ts` (language change without losing state, server HTML and hydration in Polish), `direction-contract.ts` (right-to-left keys and scrolling), `mention-field-contract.ts`, `filter-builder-contract.ts`, `country-picker-contract.ts`, `language-picker-contract.ts`, `time-zone-picker-contract.ts`, `currency-picker-contract.ts`, `emoji-picker-contract.ts`, `cli-templates-contract.ts` (the files of `library add`, served by `scripts/cli-templates.mjs`), and `accordion-disabled.ts`.
- `form-browser-contract.ts` is the only contract that runs in a real browser (`pnpm test:browser`, [decision](../../../docs/decisions/2027-01-01-vitest-browser-mode.md)). `../vitest.browser.config.ts` runs it for every adapter on the documented examples; an adapter only has a mount function in `examples.browser.*`. Put a check there only when jsdom cannot prove it: focus, keys, native dialogs, layout, scrolling, or a pressed submit or reset button.
- After `form.reset()` in a test, use `resetForm` from `reset-form.ts`: components restore their value in a later task, as a browser does.

`media-stubs.ts` gives jsdom playback and modal dialogs for tests that need them. `server-render.ts` renders without browser globals. `trusted-types.ts` makes jsdom refuse a string as HTML; import it before everything else. `../src/__tests__/support/` has a native `<dialog>` with real Escape order (`native-dialog.ts`), fingers and pointers (`pointer.ts`), and promises a test settles itself (`deferred.ts`).
- `catalog-picker-contract.ts` holds the checks that the country, language, time zone, and currency contracts share. `popover.ts` gives jsdom the popover methods, which it does not have.

## Rules and traps

- **Workspace-internal only:** `test-support/` is not exported in `packages/core/package.json` or built into `packages/core/dist/`. Adapters import it via relative paths during Vitest runs and typechecking.
- **Stay strictly framework-agnostic:** Import only `vitest` and `../src/*.js` types/helpers. Never import React, Vue, Svelte, Solid, Angular, or Remix APIs here.
- **Multi-adapter blast radius:** Editing an existing contract changes assertions for every adapter that calls it. Run all affected adapter test suites (and rebuild `@umstack/angular` before running its tests, since Angular tests `dist/`).
- **Deterministic DOM cleanup:** Always call `await view?.destroy()` and clear `document.body.replaceChildren()` in `afterEach`. Use microtask flushes or scoped fake timers — never real `setTimeout` or `requestAnimationFrame` sleeps.
- **TypeScript relative specifiers:** Use `.js` extensions on imports from `../src/*.js` so every adapter's `tsconfig` resolves them cleanly.

## HTML parity

`html-parity.ts` compares the HTML of all seven adapters for every example in `scripts/component-examples/`. A new component is compared as soon as it has the example that `pnpm docs:components` requires; there is no list to extend.

- `html-parity/<component>.html` is what most adapters render. `html-parity/differences.json` holds, per component and adapter, the exact lines that differ and the reason. Both are written by `pnpm html-parity:update`.
- **A suite fails:** first decide whether the new HTML is right. Fix the adapter, or, for a wanted change, run `pnpm html-parity:update` and read the diff like code: every line is something a user, a stylesheet or a screen reader notices.
- **A new difference has no reason:** the update fails until you write one in `differences.json`. Say why this adapter has to differ. Start a reason with "Known gap" when it is a fault that nobody has fixed yet.
- `normalizeAdapterHtml()` drops only what no browser, style or screen reader sees. Add a case to `packages/core/src/__tests__/html-parity.test.ts` before you make it drop anything else.
- Each adapter runs it in `examples.test.*`, together with `testing-examples-contract.ts` (the application test helpers on the same examples) and `overlay-memory-contract.ts`.
- An example that is written differently for one framework can carry a `parity` key with the markup to compare.
- The suites compare the first render, with closed popups. Icons are compared by place and class, not by drawing.
- Angular is compared from `dist/`, so build `@umstack/angular` first.

## Translated examples

`translated-examples-contract.ts` renders the same examples inside a provider. It fails for an English text on a Ukrainian page that the example did not pass itself (a name of the example that a chart cut with "…" counts as passed), and when a page that changes from English to Ukrainian differs from one that started Ukrainian. A new component is checked as soon as it has an example. A failure names the text: pass `i18n` to core in that adapter, or give the text a key. Extend `SAME_IN_UKRAINIAN` only for names that stay in Latin letters, and `PAST_MESSAGES` only for a hidden live region that speaks while the example starts.

## Overlays opened 100 times

`overlay-memory-contract.ts` opens and closes every documented overlay 100 times and compares what the page holds: elements, listeners, observers, intervals and animation frames (`page-resources.ts`). Add a new overlay to its `overlays` list with one way to open it and, if there are several, more ways to close it. The contract fails when nothing opens. `e2e/overlay-memory.spec.ts` does the same in Chromium with the memory of the page.

## Verification

After adding or changing a contract, run the affected adapters or the full suite:

```sh
pnpm typecheck
pnpm test
```
