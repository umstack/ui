import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import {
  ChartShapeController,
  cls,
  initialChartShapeState,
  isZoomed,
  zoomPercent,
} from '@umstack/core'
import type {
  ChartShapeMark,
  ChartShapeOptions,
  ChartShapeView,
  ChartTable,
  ChartZoomViewport,
} from '@umstack/core'

export interface ShapeFigureProps {
  class?: string
  mix?: MixValue<HTMLElement>
  onExport?: (format: 'svg' | 'png' | 'csv', filename: string) => void
}

export function chartShape<Props extends ChartShapeOptions & ShapeFigureProps & { paused?: boolean; onPausedChange?: (paused: boolean) => void }>(
  handle: Handle<Props>,
  create: (options: Props, id: string, width?: number, zoom?: ChartZoomViewport, previousDomain?: readonly [number, number]) => ChartShapeView,
) {
  let state = initialChartShapeState
  let previousDomain: readonly [number, number] | undefined
  let view = create(handle.props, handle.id)
  if (view.domain) previousDomain = view.domain
  let controller: ChartShapeController | undefined

  const bind = ref((node: HTMLElement, signal: AbortSignal) => {
    controller = new ChartShapeController(node, () => view, {
      onStateChange: next => {
        state = next
        if (!handle.signal.aborted) void handle.update()
      },
      onPausedChange: paused => {
        handle.props.onPausedChange?.(paused)
      },
      onExport: (format, filename) => {
        handle.props.onExport?.(format, filename)
      },
    })
    if (handle.props.paused !== undefined) controller.syncPaused(handle.props.paused)
    signal.addEventListener('abort', () => {
      controller?.dispose()
      controller = undefined
    }, { once: true })
  })

  return () => {
    const props = handle.props
    if (props.paused !== undefined) controller?.syncPaused(props.paused)
    view = create(props, handle.id, state.width, state.zoom, previousDomain)
    if (view.domain) previousDomain = view.domain
    controller?.syncZoomController()

    const point = view.point(state.index)
    const active = state.active && view.count > 0
    const zoomed = isZoomed(state.zoom)
    const effectivePaused = props.paused ?? state.paused
    const showToolbar = view.toolbar.zoomable || view.toolbar.exportable || view.toolbar.live

    return (
      <figure
        class={cls('chart', props.class)}
        data-type={view.type}
        data-zoomable={view.toolbar.zoomable ? 'true' : undefined}
        aria-labelledby={view.titleId}
        aria-describedby={view.description ? view.descriptionId : undefined}
        mix={[bind, props.mix]}
      >
        <div class="chart-header">
          <figcaption class="chart-caption" data-hidden={view.hideLabel ? '' : undefined}>
            <span class="chart-title" id={view.titleId}>{view.label}</span>
            {view.description && <span class="chart-description" id={view.descriptionId}>{view.description}</span>}
          </figcaption>
          {showToolbar && (
            <div class="chart-toolbar" role="toolbar" aria-label={view.label}>
              {view.toolbar.live && (
                <button
                  type="button"
                  class="chart-action"
                  data-chart-action="toggle-pause"
                  aria-pressed={effectivePaused ? 'true' : 'false'}
                >
                  {effectivePaused ? view.toolbar.labels.resume : view.toolbar.labels.pause}
                </button>
              )}
              {view.toolbar.zoomable && (
                <>
                  <button type="button" class="chart-action" data-chart-action="zoom-in" aria-label={view.toolbar.labels.zoomIn}>+</button>
                  <button type="button" class="chart-action" data-chart-action="zoom-out" aria-label={view.toolbar.labels.zoomOut} disabled={!zoomed}>−</button>
                  <button type="button" class="chart-action" data-chart-action="zoom-reset" disabled={!zoomed}>{view.toolbar.labels.zoomReset}</button>
                  {zoomed && <span class="chart-zoom-badge" aria-hidden="true">{zoomPercent(state.zoom)}%</span>}
                </>
              )}
              {view.toolbar.exportable && (
                <>
                  <button type="button" class="chart-action" data-chart-action="export-svg">{view.toolbar.labels.exportSvg}</button>
                  <button type="button" class="chart-action" data-chart-action="export-png">{view.toolbar.labels.exportPng}</button>
                  {view.table && <button type="button" class="chart-action" data-chart-action="export-csv">{view.toolbar.labels.exportCsv}</button>}
                </>
              )}
            </div>
          )}
        </div>
        <div class="chart-plot" dir="ltr">
          {view.meter && (
            <meter
              class="chart-meter-native"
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
            class="chart-image"
            role="img"
            aria-label={view.imageLabel}
            viewBox={view.viewBox}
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
            {active && point.highlight && <path key="highlight" class="chart-highlight" d={point.highlight} />}
            {view.grid.map(({ key, d, baseline }) => (
              <path key={`grid-${key}`} class="chart-grid" data-baseline={baseline ? '' : undefined} d={d} />
            ))}
            {renderMarks(view.marks)}
            {active && renderMarks(point.marks, 'point-')}
            {view.axis.map(({ key, x, y, text, anchor }) => (
              <text key={`axis-${key}`} class="chart-axis" x={x} y={y} text-anchor={anchor}>{text}</text>
            ))}
            {view.shapeLabels.map(({ key, x, y, text, anchor, role }) => (
              <text key={`label-${key}`} class="chart-shape-label" data-role={role} x={x} y={y} text-anchor={anchor}>{text}</text>
            ))}
          </svg>
          {view.empty && <p class="chart-empty">{view.empty}</p>}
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
                  {marks.length > 0 && keySymbol(marks)}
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
        <p class="chart-live-status" role="status" aria-live="polite">{state.announcement}</p>
      </figure>
    )
  }
}

function renderMarks(marks: ChartShapeMark[], prefix = 'mark-') {
  return marks.map(({ key, kind, color, d, fill, level }) => (
    <path key={prefix + key} class="chart-mark" data-kind={kind} data-color={color} data-level={level} d={d} fill={fill} />
  ))
}

function keySymbol(marks: ChartShapeMark[]) {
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
