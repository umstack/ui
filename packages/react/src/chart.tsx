import { memo, useId, useLayoutEffect, useMemo, useRef, useState, type HTMLAttributes } from 'react'
import { ChartController, barChartView, cls, donutChartView, initialChartState, lineChartView } from '@umstack/core'
import type {
  BarChartOptions,
  ChartKey,
  ChartMark,
  ChartOptions,
  ChartTable,
  ChartView,
  DonutChartOptions,
  LineChartOptions,
} from '@umstack/core'
import '@umstack/core/css/chart'

type FigureProps = Omit<HTMLAttributes<HTMLElement>, 'children' | 'aria-label' | 'aria-labelledby' | 'aria-describedby'>
export interface LineChartProps extends LineChartOptions, FigureProps {}
export interface BarChartProps extends BarChartOptions, FigureProps {}
export interface DonutChartProps extends DonutChartOptions, FigureProps {}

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

function ChartFrame<Options extends ChartOptions>({ options, create, rest }: {
  options: Options
  create: CreateView<Options>
  rest: ChartOptions & FigureProps
}) {
  const id = useId()
  const root = useRef<HTMLElement>(null)
  const [state, setState] = useState(initialChartState)
  // Exploring values re-renders this component alone, so `options` and the view keep their identity.
  const view = useMemo(() => create(options, id, state.width), [create, options, id, state.width])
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

/** The controller reads the native event; React only needs to know the value is controlled. */
const ownedByController = () => {}

const Marks = memo(function Marks({ marks }: { marks: ChartMark[] }) {
  return marks.map(({ key, kind, color, d, fill }) => (
    <path key={key} className="chart-mark" data-kind={kind} data-color={color} d={d} fill={fill} />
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
