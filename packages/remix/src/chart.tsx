import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import {
  ChartController,
  areaChartView,
  barChartView,
  calendarHeatmapView,
  cls,
  comboChartView,
  donutChartView,
  heatmapView,
  initialChartState,
  lineChartView,
  smallMultiplesView,
  sparklineView,
} from '@umstack/core'
import type {
  AreaChartOptions,
  BarChartLayout,
  BarChartOptions,
  CalendarHeatmapOptions,
  ChartAxis,
  ChartComparison,
  ChartMark,
  ChartMarkedRange,
  ChartOptions,
  ChartTable,
  ChartTargetLine,
  ChartView,
  ComboChartOptions,
  ComboChartSeries,
  DonutChartOptions,
  HeatmapOptions,
  LineChartOptions,
  SmallMultiplesOptions,
  SmallMultiplesPanel,
  SparklineOptions,
} from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/chart'

export type {
  AreaChartOptions,
  BarChartLayout,
  BarChartOptions,
  ChartAxis,
  ChartComparison,
  ChartMarkedRange,
  ChartTargetLine,
  ComboChartOptions,
  ComboChartSeries,
  SmallMultiplesOptions,
  SmallMultiplesPanel,
}

interface FigureProps {
  class?: string
  mix?: MixValue<HTMLElement>
}
export interface LineChartProps extends LineChartOptions, FigureProps {}
export interface BarChartProps extends BarChartOptions, FigureProps {}
export interface AreaChartProps extends AreaChartOptions, FigureProps {}
export interface ComboChartProps extends ComboChartOptions, FigureProps {}
export interface SmallMultiplesProps extends SmallMultiplesOptions, FigureProps {}
export interface DonutChartProps extends DonutChartOptions, FigureProps {}
export interface HeatmapProps extends HeatmapOptions, FigureProps {}
export interface CalendarHeatmapProps extends CalendarHeatmapOptions, FigureProps {}
export interface SparklineProps extends SparklineOptions {
  class?: string
  mix?: MixValue<HTMLDivElement>
}

/** Lines over ordered categories. */
export function LineChart(handle: Handle<LineChartProps>) {
  return chart(handle, lineChartView)
}

/** Grouped, stacked, or 100%-stacked columns that compare series per category. */
export function BarChart(handle: Handle<BarChartProps>) {
  return chart(handle, barChartView)
}

/** Single or stacked areas over ordered categories. */
export function AreaChart(handle: Handle<AreaChartProps>) {
  return chart(handle, areaChartView)
}

/** Bars and lines in one chart, with one axis by default and an optional clearly labelled second axis. */
export function ComboChart(handle: Handle<ComboChartProps>) {
  return chart(handle, comboChartView)
}

interface ChartPanelProps extends FigureProps {
  create: (id: string, width?: number) => ChartView
  label: string
}

function ChartPanel(handle: Handle<ChartPanelProps>) {
  return chart(handle, (props, id, width) => props.create(id, width))
}

/** Several small charts sharing one value scale. */
export function SmallMultiples(handle: Handle<SmallMultiplesProps>) {
  const contextI18n = useI18n(handle)
  return () => {
    const props = handle.props
    const resolvedI18n = props.i18n ?? contextI18n()
    const view = smallMultiplesView({ ...props, i18n: resolvedI18n, locale: props.locale ?? resolvedI18n.locale }, handle.id)
    return (
      <section
        class={cls('chart-multiples', props.class)}
        aria-labelledby={view.titleId}
        aria-describedby={view.description ? view.descriptionId : undefined}
        mix={props.mix}
      >
        <div class="chart-caption" data-hidden={view.hideLabel ? '' : undefined}>
          <span class="chart-title" id={view.titleId}>{view.label}</span>
          {view.description && <span class="chart-description" id={view.descriptionId}>{view.description}</span>}
        </div>
        {view.patterns.length > 0 && (
          <svg class="chart-defs" aria-hidden="true">
            <defs>
              {view.patterns.map(({ id, size, d }) => (
                <pattern key={id} id={id} width={size} height={size} patternUnits="userSpaceOnUse">
                  <path class="chart-texture" d={d} />
                </pattern>
              ))}
            </defs>
          </svg>
        )}
        {view.legend.length > 0 && (
          <ul class="chart-legend" role="list">
            {view.legend.map(({ key, label, value, marks }) => (
              <li key={key} class="chart-legend-item">
                {keySymbol(marks)}
                <span class="chart-legend-label">{label}</span>
                {value !== undefined && ' '}
                {value !== undefined && <span class="chart-legend-value">{value}</span>}
              </li>
            ))}
          </ul>
        )}
        {view.empty
          ? <p class="chart-multiples-empty">{view.empty}</p>
          : (
            <div class="chart-multiples-grid" style={{ '--chart-panel-min': `${view.minPanelWidth}px` } as Record<string, string>}>
              {view.panels.map(panel => (
                <ChartPanel key={panel.key} label="" create={panel.create} />
              ))}
            </div>
          )}
      </section>
    )
  }
}

/** Shares of a total. */
export function DonutChart(handle: Handle<DonutChartProps>) {
  return chart(handle, donutChartView)
}

/** Rows by columns colored by value, such as weekdays by hours. */
export function Heatmap(handle: Handle<HeatmapProps>) {
  return chart(handle, heatmapView)
}

/** Days of a year or another period colored by value. */
export function CalendarHeatmap(handle: Handle<CalendarHeatmapProps>) {
  return chart(handle, calendarHeatmapView)
}

/** Word-sized trend for a table cell or card. */
export function Sparkline(handle: Handle<SparklineProps>) {
  const contextI18n = useI18n(handle)
  return () => {
    const resolvedI18n = handle.props.i18n ?? contextI18n()
    const view = sparklineView({ ...handle.props, i18n: resolvedI18n, locale: handle.props.locale ?? resolvedI18n.locale })
    return (
      <div class={cls('sparkline', handle.props.class)} mix={handle.props.mix}>
        <svg class="sparkline-image" role="img" aria-label={view.imageLabel} viewBox={view.viewBox} preserveAspectRatio="none">
          {renderMarks(view.marks)}
        </svg>
        {view.empty && <span class="sparkline-empty" aria-hidden="true">{view.empty}</span>}
        {view.table && dataTable(view.tableLabel, view.table)}
      </div>
    )
  }
}

/** Binds a view of core to the props and the language of a chart. */
function chart<Props extends ChartOptions & FigureProps>(
  handle: Handle<Props>,
  create: (options: Props, id: string, width?: number) => ChartView,
) {
  const contextI18n = useI18n(handle)
  return () => (
    <ChartFrame
      draw={(id, width) => {
        const { props } = handle
        const i18n = props.i18n ?? contextI18n()
        return create({ ...props, i18n, locale: props.locale ?? i18n.locale }, id, width)
      }}
      figure={handle.props}
    />
  )
}

interface ChartFrameProps {
  /** New whenever the owner renders, because the owner may have changed its data in place. */
  draw: (id: string, width?: number) => ChartView
  figure: FigureProps
}

/** Exploring values updates this component alone, and then the drawing stays. */
function ChartFrame(handle: Handle<ChartFrameProps>) {
  let state = initialChartState
  let { draw } = handle.props
  let view = draw(handle.id)
  let { width } = state
  const bind = ref((node: HTMLElement, signal: AbortSignal) => {
    const controller = new ChartController(node, () => view, next => {
      state = next
      if (!handle.signal.aborted) void handle.update()
    })
    signal.addEventListener('abort', () => controller.dispose(), { once: true })
  })

  return () => {
    const { figure } = handle.props
    if (draw !== handle.props.draw || width !== state.width) {
      draw = handle.props.draw
      width = state.width
      view = draw(handle.id, width)
    }
    const point = view.point(state.index)
    const active = state.active && view.count > 0
    return (
      <figure
        class={cls('chart', figure.class)}
        data-type={view.type}
        aria-labelledby={view.titleId}
        aria-describedby={view.description ? view.descriptionId : undefined}
        mix={[bind, figure.mix]}
      >
        <figcaption class="chart-caption" data-hidden={view.hideLabel ? '' : undefined}>
          <span class="chart-title" id={view.titleId}>{view.label}</span>
          {view.description && <span class="chart-description" id={view.descriptionId}>{view.description}</span>}
        </figcaption>
        <div class="chart-plot" dir="ltr">
          <svg
            class="chart-image"
            role="img"
            aria-label={view.imageLabel}
            viewBox={`0 0 ${view.width} ${view.height}`}
            width={view.width}
            height={view.height}
          >
            {view.patterns.length > 0 && (
              <defs>
                {view.patterns.map(({ id, size, d }) => (
                  <pattern key={id} id={id} width={size} height={size} patternUnits="userSpaceOnUse">
                    <path class="chart-texture" d={d} />
                  </pattern>
                ))}
              </defs>
            )}
            {active && <path key="highlight" class="chart-highlight" d={point.highlight} />}
            {view.grid.map(({ key, d, baseline }) => (
              <path key={`grid-${key}`} class="chart-grid" data-baseline={baseline ? '' : undefined} d={d} />
            ))}
            {renderMarks(view.marks)}
            {active && renderMarks(point.marks, 'point-')}
            {view.axis.map(({ key, x, y, text, anchor, role }) => (
              <text key={`axis-${key}`} class="chart-axis" x={x} y={y} text-anchor={anchor} data-role={role}>{text}</text>
            ))}
          </svg>
          {view.empty && <p class="chart-empty">{view.empty}</p>}
          {view.center && !active && (
            <div class="chart-center" aria-hidden="true">
              <span class="chart-center-value">{view.center.value}</span>
              <span class="chart-center-label">{view.center.label}</span>
            </div>
          )}
          {/* An empty form owner keeps the control out of submission, reset, and validation. */}
          <input
            key="cursor"
            class="chart-cursor"
            type="range"
            form=""
            min={0}
            max={view.lastIndex}
            step={1}
            value={String(Math.min(state.index, view.lastIndex))}
            tabIndex={view.count > 0 ? undefined : -1}
            aria-label={view.exploreLabel}
            aria-valuetext={point.valueText}
          />
          {active && (
            <div class="chart-tooltip" data-side={point.side} style={{ left: point.left, top: point.top }} aria-hidden="true">
              <span class="chart-tooltip-title">{point.title}</span>
              {point.rows.map(({ key, label, value, marks }) => (
                <span key={key} class="chart-tooltip-row">
                  {keySymbol(marks)}
                  <span class="chart-tooltip-value">{value}</span>
                  <span class="chart-tooltip-label">{label}</span>
                </span>
              ))}
            </div>
          )}
        </div>
        {view.legend.length > 0 && (
          <ul class="chart-legend" role="list">
            {view.legend.map(({ key, label, value, marks }) => (
              <li key={key} class="chart-legend-item">
                {keySymbol(marks)}
                <span class="chart-legend-label">{label}</span>
                {value !== undefined && ' '}
                {value !== undefined && <span class="chart-legend-value">{value}</span>}
              </li>
            ))}
          </ul>
        )}
        {view.table && dataTable(view.tableLabel, view.table)}
      </figure>
    )
  }
}

function renderMarks(marks: ChartMark[], prefix = 'mark-') {
  return marks.map(({ key, kind, color, d, fill, level }) => (
    <path key={prefix + key} class="chart-mark" data-kind={kind} data-color={color} data-level={level} d={d} fill={fill} />
  ))
}

function keySymbol(marks: ChartMark[]) {
  return <svg class="chart-key" viewBox="0 0 16 16" aria-hidden="true">{renderMarks(marks)}</svg>
}

function dataTable(label: string, { caption, columns, rows }: ChartTable) {
  return (
    <details class="chart-data">
      <summary class="chart-data-toggle">{label}</summary>
      <div class="chart-data-scroll" role="group" aria-label={caption} tabIndex={0}>
        <table class="chart-table">
          <caption>{caption}</caption>
          <thead>
            <tr>{columns.map((column, index) => <th key={index} scope="col">{column}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map(({ key, header, cells }) => (
              <tr key={key}>
                <th scope="row">{header}</th>
                {cells.map((cell, index) => <td key={index}>{cell}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}
