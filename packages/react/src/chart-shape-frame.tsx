import { memo, useId, useLayoutEffect, useMemo, useRef, useState, type HTMLAttributes } from 'react'
import {
  ChartShapeController,
  cls,
  initialChartShapeState,
  isZoomed,
  zoomPercent,
} from '@umstack/core'
import type {
  ChartShapeKey,
  ChartShapeMark,
  ChartShapeOptions,
  ChartShapeView,
  ChartTable,
  ChartZoomViewport,
} from '@umstack/core'

export type ShapeFigureProps = Omit<
  HTMLAttributes<HTMLElement>,
  'children' | 'color' | 'aria-label' | 'aria-labelledby' | 'aria-describedby'
>

export interface ChartShapeFrameProps<Options extends ChartShapeOptions> {
  options: Options
  create: (options: Options, id: string, width?: number, zoom?: ChartZoomViewport, previousDomain?: readonly [number, number]) => ChartShapeView
  rest: ChartShapeOptions & ShapeFigureProps
  paused?: boolean
  onPausedChange?: (paused: boolean) => void
  onExport?: (format: 'svg' | 'png' | 'csv', filename: string) => void
}

export function ChartShapeFrame<Options extends ChartShapeOptions>({
  options,
  create,
  rest,
  paused,
  onPausedChange,
  onExport,
}: ChartShapeFrameProps<Options>) {
  const id = useId()
  const root = useRef<HTMLElement>(null)
  const [state, setState] = useState(initialChartShapeState)
  const domainRef = useRef<readonly [number, number] | undefined>(undefined)
  const callbacksRef = useRef({ onPausedChange, onExport })
  callbacksRef.current = { onPausedChange, onExport }

  const view = useMemo(
    () => create(options, id, state.width, state.zoom, domainRef.current),
    [create, options, id, state.width, state.zoom],
  )
  if (view.domain) domainRef.current = view.domain

  const currentView = useRef(view)
  const controllerRef = useRef<ChartShapeController | undefined>(undefined)
  useLayoutEffect(() => {
    currentView.current = view
    controllerRef.current?.syncZoomController()
  }, [view])
  useLayoutEffect(() => {
    if (paused !== undefined) controllerRef.current?.syncPaused(paused)
  }, [paused])
  useLayoutEffect(() => {
    const controller = new ChartShapeController(root.current!, () => currentView.current, {
      onStateChange: setState,
      onPausedChange: next => callbacksRef.current.onPausedChange?.(next),
      onExport: (format, filename) => callbacksRef.current.onExport?.(format, filename),
    })
    controllerRef.current = controller
    if (paused !== undefined) controller.syncPaused(paused)
    return () => {
      controller.dispose()
      controllerRef.current = undefined
      setState(initialChartShapeState)
    }
  }, [])

  const {
    label, description, hideLabel, locale, formatValue, labels,
    zoomable, zoomOptions, exportable, exportFilename,
    className, ...attributes
  } = rest
  const point = view.point(state.index)
  const active = state.active && view.count > 0
  const zoomed = isZoomed(state.zoom)
  const effectivePaused = paused ?? state.paused
  const showToolbar = view.toolbar.zoomable || view.toolbar.exportable || view.toolbar.live

  return (
    <figure
      {...attributes}
      ref={root}
      className={cls('chart', className)}
      data-type={view.type}
      data-zoomable={view.toolbar.zoomable ? 'true' : undefined}
      aria-labelledby={view.titleId}
      aria-describedby={view.description ? view.descriptionId : undefined}
    >
      <div className="chart-header">
        <figcaption className="chart-caption" data-hidden={view.hideLabel ? '' : undefined}>
          <span className="chart-title" id={view.titleId}>{view.label}</span>
          {view.description && <span className="chart-description" id={view.descriptionId}>{view.description}</span>}
        </figcaption>
        {showToolbar && (
          <div className="chart-toolbar" role="toolbar" aria-label={view.label}>
            {view.toolbar.live && (
              <button
                type="button"
                className="chart-action"
                data-chart-action="toggle-pause"
                aria-pressed={effectivePaused}
              >
                {effectivePaused ? view.toolbar.labels.resume : view.toolbar.labels.pause}
              </button>
            )}
            {view.toolbar.zoomable && (
              <>
                <button type="button" className="chart-action" data-chart-action="zoom-in" aria-label={view.toolbar.labels.zoomIn}>+</button>
                <button type="button" className="chart-action" data-chart-action="zoom-out" aria-label={view.toolbar.labels.zoomOut} disabled={!zoomed}>−</button>
                <button type="button" className="chart-action" data-chart-action="zoom-reset" disabled={!zoomed}>{view.toolbar.labels.zoomReset}</button>
                {zoomed && <span className="chart-zoom-badge" aria-hidden="true">{zoomPercent(state.zoom)}%</span>}
              </>
            )}
            {view.toolbar.exportable && (
              <>
                <button type="button" className="chart-action" data-chart-action="export-svg">{view.toolbar.labels.exportSvg}</button>
                <button type="button" className="chart-action" data-chart-action="export-png">{view.toolbar.labels.exportPng}</button>
                {view.table && <button type="button" className="chart-action" data-chart-action="export-csv">{view.toolbar.labels.exportCsv}</button>}
              </>
            )}
          </div>
        )}
      </div>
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
          role="img"
          aria-label={view.imageLabel}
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
          {view.axis.map(({ key, x, y, text, anchor }) => (
            <text key={key} className="chart-axis" x={x} y={y} textAnchor={anchor}>{text}</text>
          ))}
          {view.shapeLabels.map(({ key, x, y, text, anchor, role }) => (
            <text key={key} className="chart-shape-label" data-role={role} x={x} y={y} textAnchor={anchor}>{text}</text>
          ))}
        </svg>
        {view.empty && <p className="chart-empty">{view.empty}</p>}
        <input
          className="chart-cursor"
          type="range"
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
      <p className="chart-live-status" role="status" aria-live="polite">{state.announcement}</p>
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
