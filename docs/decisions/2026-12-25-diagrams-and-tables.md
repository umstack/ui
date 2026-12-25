# Diagrams and tables group (items 540–543, 560, 562, 565)

Date: 2026-12-25

## Decision

Implement the seven components of the `diagrams-and-tables` group (`OrgChart`, `FlowDiagram`, `ComparisonTable`, `PivotTable`, `CommentThread`, `ActivityFeed`, and `SeatMap`) across `@umstack/core` and all seven UI adapters (`web`, `remix`, `react`, `vue`, `svelte`, `solid`, `angular`), plus interactive playground demos, screenshot scenes, generated component guides, and Playwright E2E specs.

## Reasoning and design choices

1. **Shared core models and DOM controllers:** Following the established `DiffViewerController` pattern in `@umstack/core`, each component splits into:
   - Pure, framework-independent state, indexing, layout, grouping, diffing, and aggregation functions (tested directly in Node/jsdom including large datasets of 500–10,000 items).
   - A lightweight controller that builds and updates semantic native HTML inside the adapter's `<section>` host, ensuring identical accessibility trees, keyboard navigation, RTL direction handling (`inlineArrowStep`), live-region announcements, safe URL/text handling, and teardown across all seven adapters.
2. **Extending existing abstractions without breaking existing APIs:**
   - `OrgChartNode` is structurally compatible with `TreeItem` and reuses `foldSearchText` for Ukrainian-aware search and `inlineArrowStep` for RTL horizontal tree navigation.
   - `ComparisonTable` and `PivotTable` follow the native `<table>` semantics (`<thead>`, `<tbody>`, `<tfoot>`, `scope="col|row|colgroup"`, `aria-sort`) and `--um-*` visual tokens of `Table`, while keeping self-contained CSS subpaths so each component loads only its own stylesheet.
   - `PivotTable` automatically virtualizes visible rows above 100 flattened rows using `computePivotWindow`, keeping DOM size bounded for large summaries.
   - `ActivityFeed` extends the `Timeline` visual pattern with O(N) adjacent/windowed event coalescing (`groupActivityEvents`) and expandable sub-lists.
   - `SeatMap` unifies seat maps (`mode="seats"`) and 2D floor plans (`mode="floor-plan"`) with labeled zones, 2D spatial arrow-key navigation (`findNearestSeat`), zoom controls, and native form participation (hidden inputs + form reset).
3. **No new runtime dependencies:** All tree indexing, Kahn topological layering (with cycle safety), pivot aggregation, event coalescing, and 2D spatial navigation are implemented directly in `@umstack/core`.

## Verification limits

- All unit tests, cross-adapter contract suites (7 adapters × 7 components), React SSR/hydration checks, typechecks, builds, export checks, Oxlint, Knip, component guide checks, and RTL direction checks run in Node/jsdom.
- Playwright browser specs (`e2e/diagrams-and-tables.spec.ts`) and visual scenes (`playground/visual/scenes/*.tsx`) were written but **not executed** locally per owner instructions.
