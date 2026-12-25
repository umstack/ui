# Chart shapes, zoom, export, and jump-free live charts

- Date: 2026-12-25
- Status: Accepted
- Scope: `@umstack/core`, all seven UI adapters (`web`, `react`, `remix`, `vue`, `svelte`, `solid`, `angular`), `@umstack/mcp`, consumer skill, playground, and E2E/visual specs
- Items: 572 (Histogram), 573 (ScatterChart), 574 (Gauge), 575 (FunnelChart), 576 (Treemap), 578 (Chart zoom & pan), 579 (Chart SVG/PNG/CSV export), 580 (LiveChart without jumping)

## Decision

- Six components with their own subpath and stylesheet in all seven adapters: `Histogram`, `ScatterChart`, `Gauge`, `FunnelChart`, `Treemap`, and `LiveChart`.
- `InteractiveChart` is a separate component that gives line, bar, area, combo, and donut charts zoom and export. It takes the same options as those charts and one `type`. `LineChart`, `BarChart`, and the others do not get `zoomable` or `exportable`, so a page without zoom does not load the code for it.
- Pure view functions in `@umstack/core` return a `ChartShapeView`. One controller and one toolbar model serve every adapter, and each adapter only renders them. `chart.ts` reports its plot area and scale (`ChartView.plot`), and shares series identity and textures with the new charts.
- Helpers are public: zoom math and `ChartZoomController`, `chartTableToCsv` with the SVG and PNG helpers, `stabilizeLiveDomain`, and `LiveChartBuffer`.

## Zoom belongs to the reader, scrolling to the page

- The plain wheel and one finger always scroll the page. Zoom needs Ctrl or ⌘ with the wheel, two fingers, the keys `+ − 0`, or a button. The first version took the plain wheel and trapped readers on long pages.
- Buttons do not zoom around the pointer but around the point that is being read, and reading with the arrow keys moves the zoomed area along.
- Zoom along categories keeps the value axis, so heights stay comparable. The data table, legend, names, and CSV always describe the whole chart.
- A gauge, a funnel, and a donut have no zoom: all of their parts are visible at once.

## Export

- CSV holds raw numbers, not the formatted text of the table. The separators follow `locale`: with `uk` a decimal comma and `;`, because a Ukrainian spreadsheet reads the English form as text. Without a `locale` the format is `en-US`, like the numbers in every chart.
- Text that a spreadsheet would run as a formula gets a leading `'`, also behind another list separator inside a cell. The check must stay linear in the length of the text.
- Pictures contain the title, the legend, the colors of the current theme, and a background. A failure is shown and announced, not only logged.

## Live data

- The axis grows at once and shrinks slowly, and the label gutter has a minimum width, so the plot does not jump.
- The memory behind this is part of the view, not a value written while rendering. A discarded or repeated render therefore gives the same axis.
- `paused` set by the owner stays with the owner: the button only asks for a change. Without it the chart keeps the state. In Web the `paused` attribute is the state.
- Late samples need their time: `buffer.push(category, values, at)` puts them in place, and the same time replaces a sample.

## Accessibility

- Color never carries meaning alone: series have marker shapes, and zones, stages, and groups have textures.
- Every chart has a data table, a named drawing, and one Tab stop for reading values. The controls are a named group of ordinary buttons. A button that is not available keeps its focus and says so with `aria-disabled`.
- Nothing moves on its own except live data, which readers can pause.

## Limits

- Heat maps, the calendar heat map, sparklines, and small multiples have no zoom or export.
- The table is written again at every zoom step. A scatter chart with 5,000 points takes about 12 ms for this in core.
- `e2e/charts-shapes.spec.ts` and the visual scene were written but not run. Real touch gestures, PNG files, forced colors, and screen readers still need a check in a browser.
