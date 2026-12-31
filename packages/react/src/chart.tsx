import { memo, useId, useLayoutEffect, useMemo, useRef, useState, type HTMLAttributes } from 'react'
import { ChartController, barChartView, calendarHeatmapView, cls, donutChartView, heatmapView, initialChartState, lineChartView, sparklineView } from '@umstack/core'
import type {
  BarChartOptions,
  CalendarHeatmapOptions,
  ChartKey,
  ChartMark,
  ChartOptions,
  ChartTable,
  ChartView,
  DonutChartOptions,
  HeatmapOptions,
  LineChartOptions,
  SparklineOptions,
} from '@umstack/core'
import '@umstack/core/css/chart'

type FigureProps = Omit<HTMLAttributes<HTMLElement>, 'children' | 'color' | 'aria-label' | 'aria-labelledby' | 'aria-describedby'>
export interface LineChartProps extends LineChartOptions, FigureProps {}
export interface BarChartProps extends BarChartOptions, FigureProps {}
export interface DonutChartProps extends DonutChartOptions, FigureProps {}
export interface HeatmapProps extends HeatmapOptions, FigureProps {}
export interface CalendarHeatmapProps extends CalendarHeatmapOptions, FigureProps {}
export interface SparklineProps extends SparklineOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color'> {}

type CreateView<Options> = (options: Options, id: string, width?: number) => ChartView

/** Lines over ordered categories. */
export function LineChart(props: LineChartProps) {
  const { categories, series, height, zeroBaseline, ...rest } = props
  return <ChartFrame options={props} create={lineChartView} rest={rest} />
}

/** Grouped columns that compare series per category. */
export function BarChart(props: BarChartProps) {
  const { categories, series, height, ...rest } = props
  return <ChartFrame options={props} create={barChartView} rest={rest} />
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
    label, values, categories, variant, color, min, max, dataTable, locale, formatValue, labels, className, ...attributes
  } = props
  const view = useMemo(() => sparklineView({
    label, values, categories, variant, color, min, max, dataTable, locale, formatValue, labels,
  }), [label, values, categories, variant, color, min, max, dataTable, locale, formatValue, labels])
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
  const id = useId()
  const root = useRef<HTMLElement>(null)
  const [state, setState] = useState(initialChartState)
  const view = useView(options, create, id, state.width)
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

  const { label, description, hideLabel, locale, formatValue, labels, className, ...attributes } = rest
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
          {view.axis.map(({ key, x, y, text, anchor }) => (
            <text key={key} className="chart-axis" x={x} y={y} textAnchor={anchor}>{text}</text>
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

/**
 * Keeps the view on screen while the data is equal, so that a parent that renders again does not draw the chart again.
 * It compares only with what React has committed, because a render can be thrown away.
 */
function useView<Options extends object>(options: Options, create: CreateView<Options>, id: string, width: number | undefined): ChartView {
  const committed = useRef<{ options: Options; data: unknown; create: CreateView<Options>; width: number | undefined; view: ChartView }>(undefined)
  const shown = committed.current
  const canKeep = shown?.create === create && shown.width === width
  // Exploring values re-renders the frame alone, with the same options.
  const next = canKeep && shown.options === options ? shown
    : canKeep && sameData(options, shown.data) ? { ...shown, options }
      : { options, data: copyData(options), create, width, view: create(options, id, width) }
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
