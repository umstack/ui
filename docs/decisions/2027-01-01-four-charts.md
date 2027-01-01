# Radar, Sankey, candlestick, and sunburst charts

- Date: 2027-01-01
- Status: Accepted; the defaults below are easy to change
- Scope: `@umstack/core`, all seven UI adapters, `@umstack/mcp`, the consumer skill, and the playground
- Item: 322

## Decision

- Four components, `RadarChart`, `SankeyChart`, `CandlestickChart`, and `SunburstChart`, each with its own subpath and stylesheet, without a
  dependency. They are `ChartShapeView` functions, like the [other chart shapes](2026-12-25-charts-shapes.md), so the frame, toolbar,
  export, and controller are shared and the adapters only pass options.
- Their texts come from the localization provider of the page from the first version on. Each has a `labels` type of its own, so the
  existing `ChartShapeLabels` did not change.
- Whatever a drawing leaves out stays in the data table and in the CSV file.

## Answers for difficult data

- **A cycle in a Sankey chart.** One walk through the nodes, in the order of the data, finds the flows that lead back. They are not drawn;
  the legend, the summary, and the table say so. Drawing them as loops was rejected: the width of a loop cannot be compared, and the
  columns would have no order. Throwing an error was rejected, because one wrong row would take the whole page down. The walk visits every
  flow once and uses no recursion, so it ends for any data.
- **Negative values.** A radar chart moves its center below zero and marks the ring of zero. A flow and a slice have no negative size, so a
  Sankey and a sunburst chart list them without drawing them, as a donut does.
- **Parents in a sunburst chart** are always the sum of their children. Adding a value of their own would make a slice whose parts do
  not fill it, and nobody could see why.
- **A missing value in a radar chart** opens the outline and removes the fill. A fill across the gap would claim a value.

## Direction without color

A rising candle is hollow and a falling one solid. The default colors are green (3) and red (8), and both are options, because East Asian
markets read red as rising. Nodes of a Sankey chart and slices have the textures of the other charts, and radar series have their markers.

## Limits

- A radar and a sunburst chart do not zoom: all of their parts are visible at once.
- A Sankey chart places nodes by their longest path and then reduces crossings in a few fixed passes. It does not search for the best
  order, so a large tangle still has crossings.
- The names of radar categories that would overlap are left out of the drawing. The readout and the table have all of them.
- The browser checks and the visual scenes were written but not run. Touch, forced colors, and screen readers need a check in a browser.
