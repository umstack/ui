import { memo, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type HTMLAttributes } from 'react'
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
  ChartKey,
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
  I18nContextValue,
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

type FigureProps = Omit<HTMLAttributes<HTMLElement>, 'children' | 'color' | 'aria-label' | 'aria-labelledby' | 'aria-describedby'>
export interface LineChartProps extends LineChartOptions, FigureProps {}
export interface BarChartProps extends BarChartOptions, FigureProps {}
export interface AreaChartProps extends AreaChartOptions, FigureProps {}
export interface ComboChartProps extends ComboChartOptions, FigureProps {}
export interface SmallMultiplesProps extends SmallMultiplesOptions, FigureProps {}
export interface DonutChartProps extends DonutChartOptions, FigureProps {}
export interface HeatmapProps extends HeatmapOptions, FigureProps {}
export interface CalendarHeatmapProps extends CalendarHeatmapOptions, FigureProps {}
export interface SparklineProps extends SparklineOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color'> {}

type CreateView<Options> = (options: Options, id: string, width?: number) => ChartView

/** Lines over ordered categories. */
export function LineChart(props: LineChartProps) {
  const { categories, series, height, zeroBaseline, min, max, targets, ranges, comparison, hideLegend, ...rest } = props
  return <ChartFrame options={props} create={lineChartView} rest={rest} />
}

/** Grouped, stacked, or 100%-stacked columns that compare series per category. */
export function BarChart(props: BarChartProps) {
  const { categories, series, height, layout, min, max, targets, ranges, comparison, hideLegend, ...rest } = props
  return <ChartFrame options={props} create={barChartView} rest={rest} />
}

/** Single or stacked areas over ordered categories. */
export function AreaChart(props: AreaChartProps) {
  const { categories, series, height, stacked, zeroBaseline, min, max, targets, ranges, comparison, hideLegend, ...rest } = props
  return <ChartFrame options={props} create={areaChartView} rest={rest} />
}

/** Bars and lines in one chart, with one axis by default and an optional clearly labelled second axis. */
export function ComboChart(props: ComboChartProps) {
  const {
    categories, series, height, barLayout, zeroBaseline, secondaryZeroBaseline,
    primaryAxisLabel, secondaryAxisLabel, formatSecondaryValue, min, max, secondaryMin, secondaryMax,
    targets, ranges, comparison, hideLegend, ...rest
  } = props
  return <ChartFrame options={props} create={comboChartView} rest={rest} />
}

/** Several small charts sharing one value scale. */
export function SmallMultiples(props: SmallMultiplesProps) {
  const {
    type, categories, panels, layout, stacked, zeroBaseline, height, minPanelWidth, min, max, targets, ranges,
    label, description, hideLabel, locale, formatValue, labels, i18n: propI18n, className, style, ...attributes
  } = props
  const contextI18n = useI18n()
  const resolvedI18n = propI18n ?? contextI18n
  const id = useId()
  const view = useMemo(
    () => smallMultiplesView({ ...props, i18n: resolvedI18n, locale: locale ?? resolvedI18n.locale }, id),
    [props, resolvedI18n, locale, id],
  )
  const gridStyle = { '--chart-panel-min': `${view.minPanelWidth}px` } as CSSProperties
  return (
    <section
      {...attributes}
      className={cls('chart-multiples', className)}
      style={style}
      aria-labelledby={view.titleId}
      aria-describedby={view.description ? view.descriptionId : undefined}
    >
      <div className="chart-caption" data-hidden={view.hideLabel ? '' : undefined}>
        <span className="chart-title" id={view.titleId}>{view.label}</span>
        {view.description && <span className="chart-description" id={view.descriptionId}>{view.description}</span>}
      </div>
      {view.patterns.length > 0 && (
        <svg className="chart-defs" aria-hidden="true">
          <defs>
            {view.patterns.map(({ id: patternId, size, d }) => (
              <pattern key={patternId} id={patternId} width={size} height={size} patternUnits="userSpaceOnUse">
                <path className="chart-texture" d={d} />
              </pattern>
            ))}
          </defs>
        </svg>
      )}
      {view.legend.length > 0 && <Legend items={view.legend} />}
      {view.empty
        ? <p className="chart-multiples-empty">{view.empty}</p>
        : (
          <div className="chart-multiples-grid" style={gridStyle}>
            {view.panels.map(panel => (
              <ChartPanel key={panel.key} create={panel.create} />
            ))}
          </div>
        )}
    </section>
  )
}

function ChartPanel({ create }: { create: (id: string, width?: number) => ChartView }) {
  return <ChartFrame options={{ label: '' }} create={(_options, panelId, width) => create(panelId, width)} rest={{ label: '' }} />
}

/** Shares of a total. */
export function DonutChart(props: DonutChartProps) {
  const { items, size, hideTotal, ...rest } = props
  return <ChartFrame options={props} create={donutChartView} rest={rest} />
}

/** Rows by columns colored by value, such as weekdays by hours. */
export function Heatmap(props: HeatmapProps) {
  const { rows, columns, values, color, min, max, rowHeight, ...rest } = props
  return <ChartFrame options={props} create={heatmapView} rest={rest} />
}

/** Days of a year or another period colored by value. */
export function CalendarHeatmap(props: CalendarHeatmapProps) {
  const { items, year, start, end, firstDayOfWeek, color, min, max, rowHeight, ...rest } = props
  return <ChartFrame options={props} create={calendarHeatmapView} rest={rest} />
}

/** Word-sized trend for a table cell or card. */
export function Sparkline(props: SparklineProps) {
  const {
    label, values, categories, variant, color, min, max, dataTable, locale, formatValue, labels, i18n: propI18n, className, ...attributes
  } = props
  const contextI18n = useI18n()
  const resolvedI18n = propI18n ?? contextI18n
  const resolvedLocale = locale ?? resolvedI18n.locale
  const view = useMemo(() => sparklineView({
    label, values, categories, variant, color, min, max, dataTable, locale: resolvedLocale, formatValue, labels, i18n: resolvedI18n,
  }), [label, values, categories, variant, color, min, max, dataTable, resolvedLocale, formatValue, labels, resolvedI18n])
  return (
    <div {...attributes} className={cls('sparkline', className)}>
      <svg className="sparkline-image" role="img" aria-label={view.imageLabel} viewBox={view.viewBox} preserveAspectRatio="none">
        <Marks marks={view.marks} />
      </svg>
      {view.empty && <span className="sparkline-empty" aria-hidden="true">{view.empty}</span>}
      {view.table && <DataTable label={view.tableLabel} table={view.table} />}
    </div>
  )
}

function ChartFrame<Options extends ChartOptions>({ options, create, rest }: {
  options: Options
  create: CreateView<Options>
  rest: ChartOptions & FigureProps
}) {
  const contextI18n = useI18n()
  const resolvedI18n = options.i18n ?? contextI18n
  const id = useId()
  const root = useRef<HTMLElement>(null)
  const [state, setState] = useState(initialChartState)
  const view = useView(options, resolvedI18n, create, id, state.width)
  const current = useRef(view)
  useLayoutEffect(() => { current.current = view }, [view])
  useLayoutEffect(() => {
    const controller = new ChartController(root.current!, () => current.current, setState)
    return () => {
      controller.dispose()
      // `<Activity>` can keep this state while it hides the chart, but the next controller starts anew.
      setState(initialChartState)
    }
  }, [])

  const { label, description, hideLabel, locale, formatValue, labels, i18n: _i18n, className, ...attributes } = rest
  const point = view.point(state.index)
  const active = state.active && view.count > 0
  return (
    <figure
      {...attributes}
      ref={root}
      className={cls('chart', className)}
      data-type={view.type}
      aria-labelledby={view.titleId}
      aria-describedby={view.description ? view.descriptionId : undefined}
    >
      <figcaption className="chart-caption" data-hidden={view.hideLabel ? '' : undefined}>
        <span className="chart-title" id={view.titleId}>{view.label}</span>
        {view.description && <span className="chart-description" id={view.descriptionId}>{view.description}</span>}
      </figcaption>
      <div className="chart-plot" dir="ltr">
        <svg
          className="chart-image"
          role="img"
          aria-label={view.imageLabel}
          viewBox={`0 0 ${view.width} ${view.height}`}
          width={view.width}
          height={view.height}
        >
          {view.patterns.length > 0 && (
            <defs>
              {view.patterns.map(({ id: patternId, size, d }) => (
                <pattern key={patternId} id={patternId} width={size} height={size} patternUnits="userSpaceOnUse">
                  <path className="chart-texture" d={d} />
                </pattern>
              ))}
            </defs>
          )}
          {active && <path className="chart-highlight" d={point.highlight} />}
          {view.grid.map(({ key, d, baseline }) => (
            <path key={key} className="chart-grid" data-baseline={baseline ? '' : undefined} d={d} />
          ))}
          <Marks marks={view.marks} />
          {active && <Marks marks={point.marks} />}
          {view.axis.map(({ key, x, y, text, anchor, role }) => (
            <text key={key} className="chart-axis" x={x} y={y} textAnchor={anchor} data-role={role}>{text}</text>
          ))}
        </svg>
        {view.empty && <p className="chart-empty">{view.empty}</p>}
        {view.center && !active && (
          <div className="chart-center" aria-hidden="true">
            <span className="chart-center-value">{view.center.value}</span>
            <span className="chart-center-label">{view.center.label}</span>
          </div>
        )}
        <input
          className="chart-cursor"
          type="range"
          // An empty form owner keeps the control out of submission, reset, and validation.
          form=""
          min={0}
          max={view.lastIndex}
          step={1}
          value={Math.min(state.index, view.lastIndex)}
          onChange={ownedByController}
          tabIndex={view.count > 0 ? undefined : -1}
          aria-label={view.exploreLabel}
          aria-valuetext={point.valueText}
        />
        {active && (
          <div className="chart-tooltip" data-side={point.side} style={{ left: point.left, top: point.top }} aria-hidden="true">
            <span className="chart-tooltip-title">{point.title}</span>
            {point.rows.map(({ key, label: name, value, marks }) => (
              <span key={key} className="chart-tooltip-row">
                <KeySymbol marks={marks} />
                <span className="chart-tooltip-value">{value}</span>
                <span className="chart-tooltip-label">{name}</span>
              </span>
            ))}
          </div>
        )}
      </div>
      {view.legend.length > 0 && <Legend items={view.legend} />}
      {view.table && <DataTable label={view.tableLabel} table={view.table} />}
    </figure>
  )
}

/** How deep chart data goes: options, series, one series, its values. Anything an owner keeps below that is not followed. */
const dataDepth = 4

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && Object.getPrototypeOf(value) === Object.prototype
}

/** Copies the arrays and plain objects in chart data, because the owner may change them in place. */
function copyData(value: unknown, depth = dataDepth): unknown {
  if (!depth) return value
  if (Array.isArray(value)) return value.map(item => copyData(item, depth - 1))
  return isRecord(value) ? Object.fromEntries(Object.entries(value).map(([key, item]) => [key, copyData(item, depth - 1)])) : value
}

/** An object that `copyData` did not follow counts as changed, and so does a function, which can answer differently each time. */
function sameData(now: unknown, before: unknown, depth = dataDepth): boolean {
  if (typeof now === 'function') return false
  if (typeof now !== 'object' || now === null) return Object.is(now, before)
  if (!depth) return false
  if (Array.isArray(now)) return Array.isArray(before) && now.length === before.length
    // Unlike `every`, `findIndex` also visits the holes of a sparse array.
    && now.findIndex((item, index) => !sameData(item, before[index], depth - 1)) < 0
  if (!isRecord(now) || !isRecord(before)) return false
  const keys = Object.keys(now)
  return keys.length === Object.keys(before).length && keys.every(key => Object.hasOwn(before, key) && sameData(now[key], before[key], depth - 1))
}

interface DrawnView<Options> {
  options: Options
  data: unknown
  i18n: I18nContextValue
  create: CreateView<Options>
  width: number | undefined
  view: ChartView
}

/**
 * Keeps the view on screen while the data is equal, so that a parent that renders again does not draw the chart again.
 * It compares only with what React has committed, because a render can be thrown away.
 * The language is compared by identity: its context never changes in place, and its functions would count as new data.
 */
function useView<Options extends ChartOptions>(
  options: Options, i18n: I18nContextValue, create: CreateView<Options>, id: string, width: number | undefined,
): ChartView {
  const committed = useRef<DrawnView<Options>>(undefined)
  const shown = committed.current
  const data = { ...options, i18n: undefined }
  const canKeep = shown?.create === create && shown.width === width && shown.i18n === i18n
  // Exploring values re-renders the frame alone, with the same options.
  const next = canKeep && shown.options === options ? shown
    : canKeep && sameData(data, shown.data) ? { ...shown, options }
      : { options, data: copyData(data), i18n, create, width, view: create({ ...options, i18n, locale: options.locale ?? i18n.locale }, id, width) }
  useLayoutEffect(() => { committed.current = next })
  return next.view
}

/** The controller reads the native event; React only needs to know the value is controlled. */
const ownedByController = () => {}

const Marks = memo(function Marks({ marks }: { marks: ChartMark[] }) {
  return marks.map(({ key, kind, color, d, fill, level }) => (
    <path key={key} className="chart-mark" data-kind={kind} data-color={color} data-level={level} d={d} fill={fill} />
  ))
})

function KeySymbol({ marks }: { marks: ChartMark[] }) {
  return <svg className="chart-key" viewBox="0 0 16 16" aria-hidden="true"><Marks marks={marks} /></svg>
}

const Legend = memo(function Legend({ items }: { items: ChartKey[] }) {
  return (
    <ul className="chart-legend" role="list">
      {items.map(({ key, label, value, marks }) => (
        <li key={key} className="chart-legend-item">
          <KeySymbol marks={marks} />
          <span className="chart-legend-label">{label}</span>
          {value !== undefined && <> <span className="chart-legend-value">{value}</span></>}
        </li>
      ))}
    </ul>
  )
})

const DataTable = memo(function DataTable({ label, table }: { label: string; table: ChartTable }) {
  return (
    <details className="chart-data">
      <summary className="chart-data-toggle">{label}</summary>
      <div className="chart-data-scroll" role="group" aria-label={table.caption} tabIndex={0}>
        <table className="chart-table">
          <caption>{table.caption}</caption>
          <thead>
            <tr>{table.columns.map((column, index) => <th key={index} scope="col">{column}</th>)}</tr>
          </thead>
          <tbody>
            {table.rows.map(({ key, header, cells }) => (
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
})
