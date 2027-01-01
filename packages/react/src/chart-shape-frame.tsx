import { memo, useId, useLayoutEffect, useMemo, useRef, useState, type HTMLAttributes } from 'react'
import { ChartShapeController, chartToolbar, cls, initialChartShapeState, isPointShown } from '@umstack/core'
import type {
  ChartExportFormat,
  ChartShapeKey,
  ChartShapeMark,
  ChartShapeOptions,
  ChartShapeView,
  ChartTable,
  ChartZoomViewport,
  ChartZoomableOptions,
  LiveChartMemory,
} from '@umstack/core'
import { useI18n } from './i18n.js'

export type ShapeFigureProps = Omit<
  HTMLAttributes<HTMLElement>,
  'children' | 'color' | 'aria-label' | 'aria-labelledby' | 'aria-describedby'
>

export interface ChartShapeFrameProps<Options> {
  options: Options
  create: (options: Options, id: string, width?: number, zoom?: ChartZoomViewport, memory?: LiveChartMemory, paused?: boolean) => ChartShapeView
  rest: Omit<ChartShapeOptions & ChartZoomableOptions, 'labels'> & { labels?: unknown } & ShapeFigureProps
  onPausedChange?: (paused: boolean) => void
  onExport?: (format: ChartExportFormat, filename: string) => void
}

export function ChartShapeFrame<Options extends Pick<ChartShapeOptions, 'i18n'>>({ options, create, rest, onPausedChange, onExport }: ChartShapeFrameProps<Options>) {
  const id = useId()
  const root = useRef<HTMLElement>(null)
  const [state, setState] = useState(initialChartShapeState)
  const [memory, setMemory] = useState<LiveChartMemory>()
  const { width, zoom, paused } = state
  const contextI18n = useI18n()
  const i18n = options.i18n ?? contextI18n
  const view = useMemo(
    () => create({ ...options, i18n }, id, width, zoom, memory, paused),
    [create, options, i18n, id, width, zoom, memory, paused],
  )
  // State and not a ref: a render that React discards must not move the axis of a live chart.
  if (view.memory !== memory) setMemory(view.memory)

  const latest = useRef({ view, onPausedChange, onExport })
  const controller = useRef<ChartShapeController>(undefined)
  const pausedByReader = useRef(false)
  useLayoutEffect(() => { latest.current = { view, onPausedChange, onExport } })
  useLayoutEffect(() => {
    const current = new ChartShapeController(root.current!, () => latest.current.view, {
      onStateChange: next => {
        pausedByReader.current = next.paused
        setState(next)
      },
      onPausedChange: next => latest.current.onPausedChange?.(next),
      onExport: (format, filename) => latest.current.onExport?.(format, filename),
    }, pausedByReader.current)
    controller.current = current
    return () => {
      current.dispose()
      controller.current = undefined
      // `<Activity>` can keep this state while it hides the chart, but the next controller starts anew.
      setState({ ...initialChartShapeState, paused: pausedByReader.current })
    }
  }, [])
  useLayoutEffect(() => { controller.current?.sync() }, [view])

  const {
    label, description, hideLabel, locale, formatValue, labels, i18n: _i18n,
    zoomable, zoomOptions, exportable, exportFilename,
    className, ...attributes
  } = rest
  const point = view.point(state.index)
  const active = isPointShown(view, state)
  const toolbar = chartToolbar(view, state)

  return (
    <figure
      {...attributes}
      ref={root}
      className={cls('chart', className)}
      data-type={view.type}
      data-zoomable={view.toolbar.zoomable ? '' : undefined}
      aria-labelledby={view.titleId}
      aria-describedby={view.description ? view.descriptionId : undefined}
    >
      <figcaption className="chart-caption" data-hidden={view.hideLabel ? '' : undefined}>
        <span className="chart-title" id={view.titleId}>{view.label}</span>
        {view.description && <span className="chart-description" id={view.descriptionId}>{view.description}</span>}
      </figcaption>
      {toolbar && (
        <div className="chart-toolbar" role="group" aria-label={toolbar.name}>
          {toolbar.actions.map(({ action, text, label: name, disabled }) => (
            <button
              key={action}
              type="button"
              className="chart-action"
              data-chart-action={action}
              aria-label={name}
              aria-disabled={disabled || undefined}
            >
              {text}
            </button>
          ))}
          {toolbar.badges.map(text => <span key={text} className="chart-badge">{text}</span>)}
        </div>
      )}
      <div className="chart-plot" dir="ltr">
        {view.meter && (
          <meter
            className="chart-meter-native"
            min={view.meter.min}
            max={view.meter.max}
            value={view.meter.value}
            aria-label={view.meter.label}
            aria-valuetext={view.meter.valueText}
          >
            {view.meter.valueText}
          </meter>
        )}
        <svg
          className="chart-image"
          role={view.imageHidden ? undefined : 'img'}
          aria-label={view.imageHidden ? undefined : view.imageLabel}
          aria-hidden={view.imageHidden || undefined}
          viewBox={view.viewBox}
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
          {active && point.highlight && <path className="chart-highlight" d={point.highlight} />}
          {view.grid.map(({ key, d, baseline }) => (
            <path key={key} className="chart-grid" data-baseline={baseline ? '' : undefined} d={d} />
          ))}
          <ShapeMarks marks={view.marks} />
          {active && <ShapeMarks marks={point.marks} />}
          {view.axis.map(({ key, x, y, text, anchor, role }) => (
            <text key={key} className="chart-axis" x={x} y={y} textAnchor={anchor} data-role={role}>{text}</text>
          ))}
          {view.shapeLabels.map(({ key, x, y, text, anchor, role }) => (
            <text key={key} className="chart-shape-label" data-role={role} x={x} y={y} textAnchor={anchor}>{text}</text>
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
          form=""
          min={0}
          max={view.lastIndex}
          step={1}
          value={Math.min(state.index, view.lastIndex)}
          onChange={ownedByController}
          tabIndex={view.explorable && view.count > 0 ? undefined : -1}
          aria-hidden={!view.explorable || undefined}
          aria-label={view.exploreLabel}
          aria-valuetext={point.valueText}
        />
        {active && (
          <div className="chart-tooltip" data-side={point.side} style={{ left: point.left, top: point.top }} aria-hidden="true">
            <span className="chart-tooltip-title">{point.title}</span>
            {point.rows.map(({ key, label: name, value, marks }) => (
              <span key={key} className="chart-tooltip-row">
                {marks.length > 0 && <KeySymbol marks={marks} />}
                <span className="chart-tooltip-value">{value}</span>
                <span className="chart-tooltip-label">{name}</span>
              </span>
            ))}
          </div>
        )}
      </div>
      {view.legend.length > 0 && <ShapeLegend items={view.legend} />}
      {view.table && <ShapeDataTable label={view.tableLabel} table={view.table} />}
      <p className="chart-live-status" role="status" data-failed={state.failed ? '' : undefined}>{state.announcement}</p>
    </figure>
  )
}

const ownedByController = () => {}

const ShapeMarks = memo(function ShapeMarks({ marks }: { marks: ChartShapeMark[] }) {
  return marks.map(({ key, kind, color, d, fill, level }) => (
    <path key={key} className="chart-mark" data-kind={kind} data-color={color} data-level={level} d={d} fill={fill} />
  ))
})

function KeySymbol({ marks }: { marks: ChartShapeMark[] }) {
  return <svg className="chart-key" viewBox="0 0 16 16" aria-hidden="true"><ShapeMarks marks={marks} /></svg>
}

const ShapeLegend = memo(function ShapeLegend({ items }: { items: ChartShapeKey[] }) {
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

const ShapeDataTable = memo(function ShapeDataTable({ label, table }: { label: string; table: ChartTable }) {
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
