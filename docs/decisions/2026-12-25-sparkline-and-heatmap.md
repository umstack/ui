# Sparkline and heatmaps

- Date: 2026-12-25
- Status: Accepted; the defaults below are easy to change
- Scope: `@umstack/core` and all seven UI adapters
- Builds on: [accessible charts](2026-12-24-charts.md)

## Decision

- Add `Sparkline`, `Heatmap` (rows by columns), and `CalendarHeatmap` (days) to the existing `./chart` entry, without a
  dependency.
- `packages/core/src/heatmap.ts` returns the same `ChartView` as other charts, so the shared frame of each adapter draws
  it. Marks got a `data-level`, and the view an optional `move(index, key)` for keys in two dimensions.
- `packages/core/src/sparkline.ts` returns a smaller description. It has no controller, state, or measurement.
- `ChartLabels` got `date` and `range`, and its summary the new types, so one `labels` object serves all charts.

## Reasoning and boundaries

- **Missing is not zero.** A missing cell is crossed out and hollow, which works without color. Zero is a neutral step of
  its own when no value is negative. In a sparkline, a missing bar leaves an empty place and zero is a flat stub.
- **Range input instead of an ARIA grid.** The [grid pattern](https://www.w3.org/WAI/ARIA/apg/patterns/grid/) needs an
  element per cell, 365 for a year, and repeats what the data table already offers with native headers. The range
  input keeps one Tab stop, `aria-valuetext` names row, column, and value, and the keys follow the grid pattern (days,
  weeks, and months in a calendar). Alt and Command combinations stay with the browser.
- **Steps instead of a continuous color.** Six steps at most can be matched to a legend. Bounds are round, come from the
  axis scale of the charts, and never overlap for whole numbers. A step mixes the palette color with the surface, so it
  follows both themes; in forced colors the same steps use system colors.
- **One SVG path per step.** A year is a handful of elements instead of 365.
- **Sparkline without a Tab stop.** Fifty rows must not mean fifty stops. Its name carries a summary, and `dataTable` adds
  every value where nothing else shows them.
- **Sparkline stretched by CSS.** Strokes keep their width (`vector-effect`), so no script measures it.
- **Dates are counted in UTC** and named in the Gregorian calendar, so no time zone or daylight saving shifts a day.
- **Size.** The whole `./chart` entry grows by about 4 kB compressed, because it now has six components. The recorded
  limits were raised for that. A bundler can drop the components that an application does not import; registering all Web elements loads them all.

Not included: values printed in cells, a diverging palette for negative values, click events on cells, area sparklines.

## Known limits

- A whole year on a phone has cells about 5 pixels wide. A shorter `start` to `end` range is the alternative; the height
  stays fixed so that the page does not shift after server rendering.
- Neighboring steps have less than 3:1 contrast with each other, as in any sequential scale. The readout, the spoken text,
  and the table carry the exact value.
- Screen reader gestures on touch devices move the range input in larger jumps on long ranges, as in other charts. The
  data table reaches every cell.

## Defaults that are easy to change

- `beta` status in the playground, rows of 28 pixels (14 in a calendar), and a sparkline of 6 by 1.5 rem.
- A calendar without `year` or a range shows the year of its earliest day.

## Verification

Run on 2026-12-25 with the merged base (`merge/ideas-1224` at `4f954aa`):

- `pnpm build` (1178 entry points checked), `pnpm typecheck`, `pnpm test`, and `node --test scripts/tests/*.test.mjs`.
- `pnpm docs:components --check`, `pnpm check:direction`, and `pnpm size` after recording the chart entry.
- The core drawings were converted to an image and inspected in light and dark colors, without component CSS.
- Not run: browser, E2E, and visual checks, which were not authorized. The scene `chart--small` has no baseline yet.
  Tooltip placement, touch, real forced colors, and screen readers need a browser check.
