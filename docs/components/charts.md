# Charts

LineChart, BarChart, and DonutChart are exported from the root and `./chart` subpath of all seven adapters (`UmLineChart`, `UmBarChart`, and `UmDonutChart` in Web and Angular). They share `@umstack/core/css/chart` and have no charting dependency.

Core's `lineChartView`, `barChartView`, and `donutChartView` turn the options into one complete description: axis, SVG paths, legend, data table, and the text for each point. `ChartController` handles the pointer, keyboard focus, dismissal, and width. Adapters only render that description, so do not compute geometry or text in an adapter.

## Data

| Case | Result |
| --- | --- |
| Missing value (`null`, `undefined`, `NaN`, infinity) | The line breaks and the bar is absent. The readout and table say “No data”. A point between two gaps keeps its marker. |
| Zero in a bar chart | No visible bar; the readout and table show `0`. |
| Negative value | Bars and lines cross the zero baseline. A donut item gets no slice or share, but stays in the legend and table. |
| More values than categories | The extra positions are numbered. |
| No values at all | A visible “No data to display” message and no Tab stop. A chart that already has the focus keeps it while data reloads. |
| Long category names | The axis skips, then shortens names. The readout and table keep them complete. |
| More than eight series | Later series are neutral gray and differ by marker or texture only. Shapes repeat after sixteen, so group small series before that. |

The value axis starts at zero. LineChart accepts `zeroBaseline={false}` (`zero-baseline="false"` in Web) to fit the data; bars always start at zero.

## Accessibility

- `label` is required. It names the figure and is the visible title; `hideLabel` hides it visually only.
- The SVG is one image named with the title and a summary.
- A native range input covers the plot. Tab reaches it once, arrow keys, Home, and End move between categories or slices, and `aria-valuetext` speaks every series at that point. It belongs to no form and its input events do not leave the chart.
- Pointer movement and a tap show the same readout. Escape, a press elsewhere, or leaving the chart hides it, and Escape does not also close a surrounding dialog. The pointer can rest on the readout; on a dense chart it may move to the next value first, so use the arrow keys or the table there.
- “Data table” is a native disclosure with a captioned table of all values.
- Series differ by marker shape (lines) or texture (bars, donut) in addition to color. In forced colors, marks use system colors and these shapes alone identify the series.
- Charts have no entrance or update animation, so reduced motion needs no special handling.

The plot is always left to right, also in a right-to-left page, so the arrow keys match what is drawn.

## Theme

`--um-chart-1` to `--um-chart-8` hold the palette for each theme. Set `--chart-surface` on a chart placed on a colored panel, so that marker outlines and textures match it. Assign `color` (1 to 8) to a series or item to keep its identity when the data is filtered; series without one take the remaining colors.

## Server rendering and text

| Adapter | Server rendering |
| --- | --- |
| React, Vue | Tested, including hydration without a mismatch. |
| Remix | Tested: the server and client draw the same paths. |
| Svelte | Works from the packaged source; hydration has no test. |
| Solid | The published build targets the browser, so no `@umstack/solid` component renders on a server. |
| Angular | Not tested; `@angular/platform-server` is not part of the workspace. |
| Web | Elements render in the browser only. |

The server draws at 640 pixels, and the browser redraws at the measured width after mounting. The height never changes, so the page does not shift. Numbers use `en-US` unless `locale` is set; the browser's own locale is never used, because it could differ from the server. `labels` replaces every built-in string, and `formatValue` the number format.

In Web, `categories`, `series`, and `items` accept a JSON attribute or a property, and a property wins until it is set to `undefined`. `labels` and `formatValue` are properties.
