---
"@umstack/core": minor
"@umstack/web": minor
"@umstack/react": minor
"@umstack/remix": minor
"@umstack/vue": minor
"@umstack/svelte": minor
"@umstack/solid": minor
"@umstack/angular": minor
"@umstack/mcp": minor
---

Add six charts to every adapter: `Histogram`, `ScatterChart`, `Gauge`, `FunnelChart`, `Treemap`, and `LiveChart`.

- `zoomable` lets readers zoom and move with Ctrl or ⌘ and the wheel, two fingers, a drag, the keyboard, or buttons. The plain wheel and one finger still scroll the page.
- `exportable` saves a chart as SVG, PNG, or CSV. The CSV holds raw numbers, follows the separators of `locale`, and neutralizes formulas.
- `InteractiveChart` gives line, bar, area, combo, and donut charts the same zoom and export. `LineChart` and the others stay as small as before.
- `LiveChart` keeps its axis steady while data arrives, and readers can pause it. `LiveChartBuffer` keeps the rolling window.
- `@umstack/core` exports the helpers behind them, such as `ChartZoomController`, `chartTableToCsv`, and `downloadChartPng`.
