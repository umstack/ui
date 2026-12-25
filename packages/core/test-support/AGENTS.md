# Agent instructions for `packages/core/test-support/`

Read [core package instructions](../AGENTS.md) first. This directory holds framework-agnostic Vitest contract suites imported directly by the seven UI adapters to enforce identical observable behavior across frameworks.

## Contract suites and pattern to copy

- Copy `pagination-contract.ts` or `snippet-contract.ts` for the standard harness shape: export a `<feature>Contract(adapter, mount)` function where `mount(props)` returns `{ container, update, flush, destroy }`.
- Existing contracts: `pagination-contract.ts`, `checkbox-group-contract.ts`, `color-picker-contract.ts`, `signature-pad-contract.ts`, `phone-field-contract.ts`, `money-field-contract.ts`, `masked-input-contract.ts`, `date-collection-contract.ts`, `application-components-contract.ts`, `layout-components-contract.ts`, `hooks-contract.ts`, `media-query-contract.ts`, `snippet-contract.ts`, `command-palette-contract.ts`, `tree-view-contract.ts`, `tree-select-contract.ts`, `carousel-contract.ts`, `diff-viewer-contract.ts`, `file-viewer-contract.ts`, `chart-contract.ts`, `transfer-list-contract.ts`, `product-tour-contract.ts`, `kanban-contract.ts`, `small-chart-contract.ts`, `chat-message-contract.ts`, `direction-contract.ts` (right-to-left keys and scrolling), and `accordion-disabled.ts`.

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

## Overlays opened 100 times

`overlay-memory-contract.ts` opens and closes every documented overlay 100 times and compares what the page holds: elements, listeners, observers, intervals and animation frames (`page-resources.ts`). Add a new overlay to its `overlays` list with one way to open it and, if there are several, more ways to close it. The contract fails when nothing opens. `e2e/overlay-memory.spec.ts` does the same in Chromium with the memory of the page.

## Verification

After adding or changing a contract, run the affected adapters or the full suite:

```sh
pnpm typecheck
pnpm test
```
