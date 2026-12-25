# Diagrams and tables group (items 540–543, 560, 562, 565)

Date: 2026-12-25

## Decision

Implement the seven components of the `diagrams-and-tables` group (`OrgChart`, `FlowDiagram`, `ComparisonTable`, `PivotTable`, `CommentThread`, `ActivityFeed`, and `SeatMap`) across `@umstack/core` and all seven UI adapters (`web`, `remix`, `react`, `vue`, `svelte`, `solid`, `angular`), plus interactive playground demos, screenshot scenes, generated component guides, and Playwright E2E specs.

## Reasoning and design choices

1. **Shared core models and DOM controllers:** Following the established `DiffViewerController` pattern in `@umstack/core`, each component splits into:
   - Pure, framework-independent state, indexing, layout, grouping, diffing, and aggregation functions (tested directly in Node/jsdom including large datasets of 500–10,000 items).
   - A controller that describes semantic native HTML and patches it into the adapter's `<section>` host (see the next section), ensuring identical accessibility trees, keyboard navigation, RTL direction handling (`inlineArrowStep`), live-region announcements, safe URL/text handling, and teardown across all seven adapters.
2. **Extending existing abstractions without breaking existing APIs:**
   - `OrgChartNode` is structurally compatible with `TreeItem` and reuses `foldSearchText` for Ukrainian-aware search and `inlineArrowStep` for RTL horizontal tree navigation.
   - `ComparisonTable` and `PivotTable` follow the native `<table>` semantics (`<thead>`, `<tbody>`, `<tfoot>`, `scope="col|row|rowgroup"`, `aria-sort`) and `--um-*` visual tokens of `Table`, while keeping self-contained CSS subpaths so each component loads only its own stylesheet.
   - `PivotTable` automatically virtualizes visible rows above 100 flattened rows using `computePivotWindow`, keeping DOM size bounded for large summaries.
   - `ActivityFeed` extends the `Timeline` visual pattern with O(N) adjacent/windowed event coalescing (`groupActivityEvents`) and expandable sub-lists.
   - `SeatMap` unifies seat maps (`mode="seats"`) and 2D floor plans (`mode="floor-plan"`) with labeled zones, 2D spatial arrow-key navigation (`findNearestSeat`), zoom controls, and native form participation (hidden inputs + form reset).
3. **No new runtime dependencies:** All tree indexing, Kahn topological layering (with cycle safety), pivot aggregation, event coalescing, and 2D spatial navigation are implemented directly in `@umstack/core`.

## Rendering: one description for the server and the browser

The first version followed `DiffViewerController`: it filled an empty `<section>` with `replaceChildren()` after every render. The review of 2026-12-25 replaced that, for two reasons. The server HTML was empty, although these components are mostly readable content. And every render of the owner rebuilt the elements, which lost focus, typed answers, selection, and scroll position.

- `packages/core/src/element-view.ts` describes the elements once. `viewToHtml()` turns the description into server markup, and `patchView()` changes the live elements to match it. An element that is still wanted keeps its identity, and nothing is written when nothing changed.
- **React, Remix, Vue, Svelte, and Angular** put the content into the first HTML. The browser takes the same elements over. Remix gets the markup only on a server, because it writes `innerHTML` again while it hydrates.
- **Web and Solid stay client-only.** Custom elements have no server renderer in this library, and `@umstack/solid` is built for the DOM only. Both send the element with its accessible name, and the content appears when the script runs.
- Angular is tested with its server platform token and server mode flag, not with `@angular/platform-server`, which the workspace does not install.
- Server markup cannot know the language, time zone, or plural rules of the reader. `locale` (`en-US`) and `timeZone` (`UTC`) are options with fixed defaults, as in the charts, so the server and the browser agree.

**Later on the same day:** `element-view.ts` and its HTML strings are gone. These components use `view.ts` and real elements. See [one view module](2026-12-25-umstack-250-ideas.md#one-view-module-instead-of-three-done).

## Rules set in the review

- **PivotTable:** totals come from the records. A cell without a number is `null` and shows a dash. Empty cells sort last in both directions.
- **CommentThread:** the text stays in the field until the promise of the owner settles. Web addresses become links, and nothing else in a comment is interpreted.
- **ActivityFeed:** events of different days are never joined. `groupWindowMs` limits the gap between two neighbours, not the length of the whole group.
- **SeatMap:** a chosen place that is taken leaves the choice at once, and the owner hears about it once.
- **Explicit switches:** Vue, Angular, and Web cannot see whether somebody listens to an event, so `allowDelete` and `selectableCells` turn the delete button and the pressable cells on. In the other adapters the callback is enough.

## Limits

- No custom content for a person, step, cell, comment, event, or place. The controllers own the content, so slots need another design. This can be added later without a breaking change.
- FlowDiagram writes connections as text and does not draw arrows between steps.

## Verification limits

- All unit tests, cross-adapter contract suites (7 adapters × 7 components), server HTML and hydration checks (React, Remix, Vue, Svelte; Angular server HTML only), typechecks, builds, export checks, Oxlint, Knip, component guide checks, and RTL direction checks run in Node/jsdom.
- Playwright browser specs (`e2e/diagrams-and-tables.spec.ts`) and visual scenes (`playground/visual/scenes/*.tsx`) were written but **not executed** locally per owner instructions.
