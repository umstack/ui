# Chart shapes, zoom, export, and jump-free live charts

- Date: 2026-12-25
- Status: Accepted
- Scope: `@umstack/core`, all seven UI adapters (`web`, `react`, `remix`, `vue`, `svelte`, `solid`, `angular`), `@umstack/mcp`, consumer skill, playground, and E2E/visual specs
- Items: 572 (Histogram), 573 (ScatterChart), 574 (Gauge), 575 (FunnelChart), 576 (Treemap), 578 (Chart zoom & pan), 579 (Chart SVG/PNG/CSV export), 580 (LiveChart without jumping)

## Decision

- Add six standalone chart components with individual subpath exports and CSS files across all seven adapters: `Histogram` (`./histogram`), `ScatterChart` (`./scatter-chart`), `Gauge` (`./gauge`), `FunnelChart` (`./funnel-chart`), `Treemap` (`./treemap`), and `LiveChart` (`./live-chart`).
- Export framework-independent shared helpers from `@umstack/core`:
  - `chart-zoom.ts`: normalized viewport math (`zoomAround`, `panZoomViewport`, `zoomByStep`, `clampZoomViewport`, `zoomVisibleDomain`, `zoomVisibleYDomain`, `viewBoxForZoom`) and `ChartZoomController` supporting mouse wheel, pointer drag, two-finger touch pinch, keyboard (`+`, `-`, `0`, `Shift+Arrow*`), and accessible toolbar buttons.
  - `chart-export.ts`: `chartTableToCsv` (RFC 4180, UTF-8 BOM for Ukrainian/Unicode text, safe formula neutralization that preserves negative numbers), `serializeChartSvg` (computed CSS theme-color inlining + `<title>` + background), `svgToPngBlob` (offscreen retina `<canvas>`), and download helpers (`downloadChartCsv`, `downloadChartSvg`, `downloadChartPng`).
  - `live-chart.ts`: `stabilizeLiveDomain` (immediate expansion with headroom, steady hold across noise, gentle shrink damping) and `LiveChartBuffer` (fixed-window rolling buffer with pause/resume queuing).
- Keep all new files separate from `packages/core/src/chart.ts`, `packages/core/src/css/chart.css`, and `packages/*/src/chart.*` so parallel work on stacked/area/combo bars (`charts-bars`) merges without conflicts, while reusing `chart.ts` pure helpers (`chartTicks`, `numberFormats`, `categoryAxis`, `clamp`, `round`, `truncate`, etc.).

## Reasoning and boundaries

- **Non-color encoding everywhere:** Scatter series use 16 distinct marker shapes (solid then hollow); Gauge zones, Funnel stages, and Treemap groups use 16 distinct SVG texture patterns; forced-colors mode maps every mark and label to system colors (`Canvas`, `CanvasText`, `Highlight`, `GrayText`) with zero `--um-*` fallbacks inside `@media (forced-colors: active)`.
- **Text and table alternatives:** Every chart renders a native `<details>` disclosure containing a captioned `<table>` with `scope="col"` and `scope="row"`, a named SVG (`role="img"`), and a single-Tab-stop native range input (`form=""` so it never joins an outer `<form>`). `Gauge` additionally renders a native `<meter>` element (`aria-valuetext` includes value, unit, share, active zone, and target).
- **Valid figure semantics:** `<figcaption>` is always a direct child of `<figure>`, with the optional `role="toolbar"` strip as its sibling. Every toolbar action button is at least 32×32 px (44×44 px on coarse pointers), exceeding the 24 px target minimum, and announces zoom/export/pause state changes through a polite status region (`role="status"`).
- **Zero animations and jump-free live updates:** `chart-shapes.css` contains zero CSS animations or transitions (safe under `prefers-reduced-motion`). `LiveChart` stabilizes its Y-axis domain with expansion headroom + damping and enforces a minimum Y-axis label gutter (`gutterWidth`, default 56 px) so digit count changes never shift the plot horizontally.
- **No new runtime dependencies:** All binning (Freedman–Diaconis, Sturges, Scott), Bruls–Huizing–van Wijk squarification, arc geometry, zoom math, and SVG/PNG/CSV export are implemented directly in TypeScript with zero external dependencies.

## Verification limits

- Unit tests, cross-adapter contract tests across all seven frameworks, React/Vue SSR hydration, Remix SSR parity, Oxlint, Knip, direction check, component guide check, and full workspace builds ran in Node/jsdom.
- Playwright (`e2e/charts-shapes.spec.ts`) and visual regression scenes (`playground/visual/scenes/charts-shapes.tsx`) were authored but **not executed**, per owner instructions awaiting browser-run approval. Real pointer drag/pinch geometry, browser PNG canvas rasterization, forced-colors rendering, and screen-reader announcements remain to be verified in a real browser.
