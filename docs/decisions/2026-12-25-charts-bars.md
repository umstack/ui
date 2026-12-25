# Group charts-bars (items 568–571, 577, 581)

Date: 2026-12-25

## Decision

Extend the existing `@umstack/core` `ChartView` + `ChartController` + `@umstack/core/css/chart` system rather than introducing a parallel charting pipeline:

- **568 (Stacked and 100%-stacked bars):** Extend `BarChart` (`barChartView`) with `layout: 'grouped' | 'stacked' | 'percent'`.
  - In `'stacked'` mode, positive values stack upward from `0` and negative values stack downward from `0` (diverging stack) so segments never overlap or cancel visually. Missing values are omitted (contribute `0` to the stack and report `"No data"` in readout/table). Zero draws no bar while keeping `0` in readout/table. Only the outermost positive/negative end receives rounded corners; interior joints are flush.
  - In `'percent'` mode, only positive values take a share of `0%–100%` (matching `DonutChart`, scaled by the largest positive value per category to prevent overflow). Negative and missing values draw no bar and receive no share (`–`), while their raw values remain in the legend, readout, and data table.
- **569 (Area chart, single and stacked):** Add `AreaChart` (`areaChartView`) supporting single/overlapping (`stacked: false`) and cumulative stacked (`stacked: true`) modes, with translucent fills, non-color textures past the first series, top lines, markers, gap breaking, and isolated-point markers.
- **570 (Line and bars in one chart):** Add `ComboChart` (`comboChartView`) drawing bars behind lines, sharing a single left axis by default, and adding a clearly labelled right axis (`primaryAxisLabel`, `secondaryAxisLabel`, `formatSecondaryValue`) whenever any series sets `axis: 'secondary'`.
- **571 (Target line and marked range):** Add `targets` and `ranges` to `CartesianChartOptions` via composable `buildAnnotations`. Finite annotations widen the automatic value scale, render with distinct non-color cues (dashed line for targets, shaded dashed-border band behind data for ranges), and are named in the legend, point readout (`aria-valuetext` + tooltip), and data table.
- **577 (Several small charts with one scale):** Add `min`/`max` bounds to `CartesianChartOptions`, export `sharedChartDomain`, and add `SmallMultiples` (`smallMultiplesView`) rendering responsive panels sharing one unified scale, consistent series color slots, and a hoisted shared legend when panels share the same series.
- **581 (Comparison with the previous period):** Add `comparison: { label?, series, categories? }` to `CartesianChartOptions` via `compareValue`. Previous-period series align by position, inherit the paired series color with distinct dashed/hollow/outlined marks, and include signed absolute and relative percentage change (`diff / |previous|`, omitting percentage when `previous === 0`) in readout and data table.

## Composable extension points

For Wave 2 (`charts-shapes`: scatter, histogram, gauge, funnel, treemap, zoom, export), `packages/core/src/chart.ts` exposes composable pure helpers (`createValueScale`, `stackSeries`, `buildAnnotations`, `compareValue`, `sharedChartDomain`, `chartIdentities`, `ChartTextures`, `markerPath`) documented in [docs/components/charts.md](../components/charts.md). All seven adapters render new `ChartMark['kind']` values through the existing `ChartFrame` without framework-specific geometry logic.

## Review on the same day

The review by a second model changed these behaviors, each with a test that failed before:

- A group of small multiples keeps its panels while no panel has values. Replacing them with one message dropped the focus on every reload, which single charts never do.
- Annotations never land outside the plot: they follow the axis in use, and shares accept `0..1` only.
- Stacked combo bars draw their previous period as a second stack, instead of naming it in the legend only.
- A zero in a series that is otherwise negative stays on the negative side of a stacked area.
- Solid and Web keep the element of each panel across updates, and Web panels work again after the element moved in the page.

## Verification limits

- Core arithmetic (`chartTicks`, `createValueScale`, `stackSeries`, `compareValue`, `sharedChartDomain`) is verified with seeded property-style tests (Mulberry32) and unit tests; all seven adapters pass the shared `chart-bars-contract.ts` suite, plus React/Vue SSR hydration and Remix server/client path parity.
- `e2e/charts-bars.spec.ts` and `playground/visual/scenes/chart--bars.tsx` are written but **not executed** in a browser, per the brief (browser/Playwright/visual runs await owner permission).
- `scripts/bench/bundle-sizes.json` is intentionally not committed (recorded during integration).
