# Charts

LineChart, BarChart, AreaChart, ComboChart, SmallMultiples, DonutChart, Heatmap, CalendarHeatmap, and Sparkline are exported from the root and `./chart` subpath of all seven adapters (with the `Um` prefix in Web and Angular). They share `@umstack/core/css/chart` and have no charting dependency.

Core's `lineChartView`, `barChartView`, `areaChartView`, `comboChartView`, `donutChartView`, `heatmapView`, and `calendarHeatmapView` turn options into one complete `ChartView` description: axis, SVG paths, legend, data table, and the text for each point. `smallMultiplesView` computes one shared domain across several panels and builds one `ChartView` per panel. `ChartController` handles the pointer, keyboard focus, dismissal, and width. Adapters only render that description, so do not compute geometry or text in an adapter. `sparklineView` returns a smaller description without a controller.

## Data

| Case | Result |
| --- | --- |
| Missing value (`null`, `undefined`, `NaN`, infinity) | The line or area breaks and the bar is absent. In stacked bars it contributes `0` to the stack; in 100%-stacked bars it takes no share. The readout and table say “No data”. A point between two gaps keeps its marker. |
| Zero in a bar chart | No visible bar; the readout and table show `0` (and `0%` in 100%-stacked bars when the category has positive values). |
| Negative value | Grouped bars and lines cross the zero baseline. Stacked bars and stacked areas diverge from zero: positive values stack upward and negative values stack downward so segments never overlap. In 100%-stacked bars and donuts, negative values get no bar/slice and no share (`–`), while staying in the legend, readout, and data table. |
| More values than categories | The extra positions are numbered. |
| No values at all | A visible “No data to display” message and no Tab stop. A chart that already has the focus keeps it while data reloads. |
| Long category names | The axis skips, then shortens names. The readout and table keep them complete. |
| More than eight series | Later series are neutral gray and differ by marker or texture only. Shapes repeat after sixteen, so group small series before that. |

The value axis starts at zero. LineChart and unstacked AreaChart accept `zeroBaseline={false}` (`zero-baseline="false"` in Web) to fit the data; bars and stacked areas always include zero.

## Stacked bars, area charts, and combo charts

- **BarChart `layout`** (`'grouped' | 'stacked' | 'percent'`, default `'grouped'`):
  - `'stacked'` diverges positive sums upward and negative sums downward from zero, rounds only the outermost end of each stack, and adds a `Total` column and readout entry when there are multiple series.
  - `'percent'` scales each category's positive values to `0%–100%` (scaling by the largest value to stay finite on huge numbers). Negative and missing values take no share (`–`) and draw no bar, while their raw values remain in the readout and table. When no positive value exists in any category, the chart shows “No data to display” while keeping the table.
- **AreaChart**: draws translucent fills (`data-kind="area"`), textures for series past the first, top lines, and markers. Set `stacked` to stack areas cumulatively around zero with `Total` in the readout and table. Gaps break both polygons and lines; isolated points keep their marker.
- **ComboChart**: combines `type: 'bar'` and `type: 'line'` series in one chart, drawing bars behind lines.
  - Uses **one shared left value axis by default**.
  - `barLayout="stacked"` stacks the bars of each axis; a previous period stands beside them as its own stack.
  - When any series sets `axis: 'secondary'`, a right value axis is drawn with its own ticks and optional `formatSecondaryValue`. Both axes are always clearly labelled at the top of the plot (`primaryAxisLabel` / `secondaryAxisLabel`, falling back to the series name or `labels.primaryAxis` / `labels.secondaryAxis`) and named in the image summary, legend, and table.

## Target lines and marked ranges

All cartesian charts (`LineChart`, `BarChart`, `AreaChart`, `ComboChart`, and `SmallMultiples`) accept:

- `targets`: `{ label, value, axis?, color? }[]` — horizontal dashed reference lines drawn above data marks.
- `ranges`: `{ label, from, to, axis?, color? }[]` — shaded, dashed-outline bands drawn behind data marks (`from` and `to` may be in either order).

Finite targets and ranges widen the automatic value scale so they never clip. In `layout="percent"`, pass fractions in `0..1`, such as `0.5` for `50%`: ranges are cut to that span, and a target outside it is left out. In a combo chart, an annotation belongs to the axis in use when there is only one, and is left out when its axis has no values. Every target line and marked range is named with its formatted value or bounds in **the legend, the point readout (`aria-valuetext` and tooltip), and the data table**.

## Several small charts with one scale

- Every cartesian chart accepts optional `min` and `max` bounds (data outside them widens the axis) for manual synchronization using `sharedChartDomain`.
- `SmallMultiples` renders a responsive CSS grid of `line`, `bar`, or `area` panels sharing one automatically computed domain (`sharedChartDomain`), consistent series colors by series name, and a single hoisted legend when all panels share the same series. Each panel mounts its own native range input, controller, and data table. A panel without values shows its own message and stays in place, so reloading data keeps the focus; the group shows a message only without panels. Give panels a stable `key` when their order changes. The palette has eight colors, so with more than eight series names across all panels, assign `color` yourself.

## Comparison with the previous period

All cartesian charts accept `comparison: { label?, series, categories? }`, aligned by position with `categories` and `series` (a previous series without a current one is ignored):

- Previous-period series inherit their paired series' palette slot and render with a distinct non-color cue: dashed strokes and hollow markers (`comparison-line`, `comparison-marker`) for lines/areas, and outlined tinted bars (`comparison-bar`) paired beside current bars.
- The readout (`aria-valuetext` and tooltip) and data table report the current value, previous-period value, and signed difference with relative percentage change (`diff / |previous|`, omitting percentage when `previous === 0` or either value is missing).

## Heatmaps

| Case | Result |
| --- | --- |
| Missing value or absent day | A crossed-out empty cell, with its own legend entry “No data”. |
| Zero, without negative values | A neutral cell with its own legend entry, so nothing differs from little. |
| Other values | Up to six round steps from the surface color to the full palette color. The legend shows their bounds; whole numbers never share one (1–10, 11–20). |
| Negative values | One scale from the lowest to the highest value. There is no diverging palette. |
| `min`, `max` | Fix the scale, so that several heatmaps compare. Data outside them widens it. |
| Calendar range | `start` and `end`, else `year`, else the year of the earliest item. Two years at most; other dates are ignored. |
| First weekday | `firstDayOfWeek`, else the locale's. |

The width follows the container and the height stays fixed. A whole year has 53 columns, which are about 5 pixels wide on a phone: arrow keys and the table still reach every day, but prefer a shorter range there.

One Tab stop reads all cells through the same range input as other charts, with keys for two dimensions:

| Key | Heatmap | Calendar |
| --- | --- | --- |
| Left, Right | Previous, next column | Previous, next week |
| Up, Down | Previous, next row | Previous, next day |
| Home, End | First, last cell of the row | First, last day of the week |
| Ctrl+Home, Ctrl+End | First, last cell | First, last day |
| Page Up, Page Down | First, last row | Previous, next month |

## Sparkline

A sparkline is one image named with its label and a summary (count, extremes, first, last, and missing values). It has no Tab stop, so a table with fifty of them stays quick to walk through. `dataTable` adds the same disclosure as other charts, for a card where nothing else shows the values.

- `variant="line"` fits its scale to the data and breaks at a missing value. A dot marks the last known value.
- `variant="bar"` includes zero. A zero is a flat neutral stub, and a missing value leaves its place empty.
- Give rows that readers compare the same `min` and `max`.
- CSS sizes it: set `--sparkline-width` (6rem) and `--sparkline-height` (1.5rem) on it or on a parent. It draws the same on a server and in the browser.

## Histogram, scatter chart, gauge, funnel, tree map, live chart, and four more

Each of these has its own subpath, such as `./histogram`, and its own stylesheet, so a page loads only the charts it shows.

| Component | Main options | Good to know |
| --- | --- | --- |
| `Histogram` | `values`, `bins`, `binEdges`, `density` | Values outside your own `binEdges` are not drawn; the summary counts them. |
| `ScatterChart` | `series` with `{ x, y, size?, label? }` | Every series has its own marker. A point that covers others says how many. |
| `Gauge` | `value`, `min`, `max`, `target`, `zones` | Contains a native `<meter>`. Zones have a texture and a name, not only a color. |
| `FunnelChart` | `stages` | Shows the share of the first stage and of the stage before. |
| `Treemap` | `items`, one level of `children` | Zero and missing items stay in the data table. |
| `RadarChart` | `categories`, `series`, `min`, `max`, `hideArea` | One scale for all categories, from the center outward. |
| `SankeyChart` | `links` with `{ source, target, value }`, `nodes` | Each flow is as wide as its value. Arrow keys follow the flows. |
| `CandlestickChart` | `items` with `{ label, open, high, low, close }`, `risingColor`, `fallingColor` | Rising bodies are hollow and falling ones solid. The value axis does not start at zero. |
| `SunburstChart` | `items` with any depth of `children`, `maxDepth`, `size`, `hideTotal` | An item with children is the sum of them. |
| `LiveChart` | `categories`, `series`, `windowSize`, `paused` | The value axis grows at once and shrinks slowly, so the lines do not jump. |

`LiveChartBuffer` from `@umstack/core` keeps the last samples and holds new ones while the chart is paused. When samples can arrive late or twice, pass their time as the third argument of `push`. Leave `paused` out to let the chart keep the pause itself. If you set it, change it in `onPausedChange`, because the button only asks for the change.

### Data that a radar, Sankey, candlestick, or sunburst chart cannot draw

Nothing disappears silently: whatever the drawing leaves out is still in the data table and in the CSV file.

| Case | Radar | Sankey | Candlestick | Sunburst |
| --- | --- | --- | --- | --- |
| No values | “No data to display” and no Tab stop | The same | The same | The same |
| One value | One marker on its spoke | One flow between two nodes | One candle | A full ring |
| Zero | The marker is at the center | No flow | A candle at zero | No slice |
| Negative value | The center moves below zero, and the ring of zero is marked | No flow | Drawn as it is | No slice and no share |
| Missing value | The outline opens, and the series has no fill | No flow | A period without all four values leaves a gap | No slice |
| Long names | Shortened, or left out where two would overlap | Shortened | The axis skips, then shortens them | Shortened, or left out in a thin slice |
| Many items | The names are thinned out | Nodes get closer and thinner | Candles become thin lines; zoom in to see them | Thin slices stay reachable with the arrow keys |

- **A radar chart with one or two categories** has no shape, so it shows round rings and no fill.
- **A Sankey chart with a cycle** cannot be drawn in order. One flow of each circle, the one that leads back to an earlier node in the order of your data, is not drawn. The same goes for a flow from a node to itself. The legend and the summary say how many there are, and the table names each of them. Put the flow that starts the process first in `links`.
- **A candlestick item whose `high` or `low` contradicts** the other two values keeps its texts, and its line covers all four values.
- **A sunburst deeper than `maxDepth`** (5 by default, 8 at most) counts the deeper items in the ring above. An item that contains itself ends there.

One Tab stop reads each of them. Radar and candlestick charts move like a line chart. The other two have keys of their own:

| Key | Sankey | Sunburst |
| --- | --- | --- |
| Left, Right | Along the flow: node, flow, node | Previous, next part of the ring |
| Up, Down | Previous, next node of the column, or flow of the same node | Around, inside |
| Home, End | First node, last flow | First, last part of the ring |
| Ctrl+Home, Ctrl+End | The same | First, last part of the chart |

## Zoom, move, and export

`Histogram`, `ScatterChart`, `Treemap`, `SankeyChart`, `CandlestickChart`, and `LiveChart` accept `zoomable`, and all of the ten accept `exportable`. A radar and a sunburst chart do not zoom.

For a line, bar, area, combo, or donut chart, use `InteractiveChart` with its `type`. It takes the options of those charts. They stay without zoom and export, so they load less code. A donut and a gauge do not zoom, because all of their parts are visible at once. Heatmaps, sparklines, and small multiples have neither.

| Input | Result |
| --- | --- |
| Ctrl or ⌘ and the wheel, or a two-finger pinch | Zoom around that place |
| `+`, `-`, `0` while the chart has the focus | Zoom in, zoom out, whole chart |
| Drag, or Shift and an arrow key | Move a zoomed chart |
| Wheel alone, or one finger | Scroll the page, as elsewhere |
| Arrow keys | Read the next value; a zoomed chart moves along |

Every action also has a button. Zoom along categories keeps the value axis, so heights stay comparable. The data table, the legend, and the CSV file always hold the whole chart.

- **SVG and PNG** contain the title, the legend, and the colors of the current theme. Fonts are named, not embedded.
- **CSV** holds the raw numbers. `locale` sets the separators: a decimal point and `,` by default, a decimal comma and `;` for `uk`. Set it, because a spreadsheet in Ukrainian reads `1.5` as a date or text. Text that a spreadsheet would run as a formula gets a leading `'`.
- `onExport(format, filename)` tells you that a file was saved (`um-export` in Web, `(chartExport)` in Angular). When saving fails, the chart shows a message.

## Contributor notes: adding a chart type

A chart with categories and a value axis returns a `ChartView` and uses `ChartController`. A chart of another shape, or one with zoom, export, or pause, returns a `ChartShapeView` and uses `ChartShapeController` with `chartToolbar`. Both share these parts:

- **Composable primitives in `packages/core/src/chart.ts`** (re-exported from `@umstack/core` where public):
  - `chartTicks(min, max, target)` and `createValueScale(options)` compute rounded ticks, truncated labels, and finite overflow-safe `y(value)` projections (including shared `explicitMin`/`explicitMax` and `fixedPercent`).
  - `stackSeries(rows, count, mode)` computes diverging `'stacked'` or positive-only `'percent'` segments and totals.
  - `buildAnnotations(targets, ranges, context)` emits `behindMarks`, `aboveMarks`, `legend`, `readoutRows`, `readoutText`, and `tableColumns` for any cartesian view.
  - `compareValue(current, previous, formats)` computes signed absolute and percentage differences.
  - `sharedChartDomain(panels, options)` computes unified bounds across panels.
  - `chartIdentities(colors)`, `ChartTextures`, `markerPath(shape, x, y, radius)`, `categoryAxis`, `numberFormats`, `frame`, `resolveLabels`, `safeId`, and `emptyPoint` provide shared identity, formatting, and frame plumbing.
- **Rendering contract**: `ChartFrame` in all seven adapters renders any `ChartView` automatically—adding a new `ChartMark['kind']` only requires adding CSS rules (including `@media (forced-colors: active)`) in `packages/core/src/css/chart.css`.
- **Zoom and export**: `interactiveChartView` draws a slice of the categories with an existing view function and keeps its value axis. `ChartView.plot` tells it where the plot is. A new cartesian type needs one more `case` there.

## Accessibility

- `label` is required. It names the figure and is the visible title; `hideLabel` hides it visually only.
- The SVG is one image named with the title and a summary.
- A native range input covers the plot. Tab reaches it once, arrow keys, Home, and End move between categories or slices, and `aria-valuetext` speaks every series at that point. It belongs to no form and its input events do not leave the chart.
- Pointer movement and a tap show the same readout. Escape, a press elsewhere, or leaving the chart hides it, and Escape does not also close a surrounding dialog. The pointer can rest on the readout; on a dense chart it may move to the next value first, so use the arrow keys or the table there.
- “Data table” is a native disclosure with a captioned table of all values.
- Series differ by marker shape (lines), texture (bars, areas, donut), dash pattern (targets, comparison lines), or outline (comparison bars) in addition to color. In forced colors, marks use system colors and these shapes alone identify the series.
- Charts have no entrance or update animation, so reduced motion needs no special handling.

The plot is always left to right, also in a right-to-left page, so the arrow keys match what is drawn.

## Theme

`--um-chart-1` to `--um-chart-8` hold the palette for each theme. Set `--chart-surface` on a chart, or on a `SmallMultiples` group, placed on a colored panel, so that marker outlines and textures match it. Assign `color` (1 to 8) to a series or item to keep its identity when the data is filtered; series without one take the remaining colors.

## Server rendering and text

| Adapter | Server rendering |
| --- | --- |
| React, Vue | Tested, including hydration without a mismatch (including AreaChart, ComboChart, SmallMultiples, stacked bars, annotations, period comparison, and the shape charts). |
| Remix | Tested: the server and client draw the same paths. |
| Svelte | Works from the packaged source; hydration has no test. |
| Solid | The published build targets the browser, so no `@umstack/solid` component renders on a server. |
| Angular | Not tested; `@angular/platform-server` is not part of the workspace. |
| Web | Elements render in the browser only. |

The server draws at 640 pixels, and the browser redraws at the measured width after mounting. The height never changes, so the page does not shift. Numbers follow `locale`, which comes from the [localization provider](localization.md). `labels` replaces every built-in string, and `formatValue` the number format.

In Web, `categories`, `series`, `items`, `links`, `nodes`, `targets`, `ranges`, `comparison`, and `panels` accept a JSON attribute or a property, and a property wins until it is set to `undefined`. `labels`, `formatValue`, and `formatSecondaryValue` are properties.
