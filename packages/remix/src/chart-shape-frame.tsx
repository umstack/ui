import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { ChartShapeController, chartToolbar, cls, initialChartShapeState, isPointShown } from '@umstack/core'
import type { ChartExportFormat, ChartShapeMark, ChartShapeOptions, ChartShapeView, ChartTable, ChartZoomViewport, LiveChartMemory } from '@umstack/core'
import { useI18n } from './i18n.js'

export interface ShapeFigureProps {
  class?: string
  mix?: MixValue<HTMLElement>
  onExport?: (format: ChartExportFormat, filename: string) => void
}

export function chartShape<Props extends ShapeFigureProps & Pick<ChartShapeOptions, 'i18n'> & { onPausedChange?: (paused: boolean) => void }>(
  handle: Handle<Props>,
  create: (options: Props, id: string, width?: number, zoom?: ChartZoomViewport, memory?: LiveChartMemory, paused?: boolean) => ChartShapeView,
) {
  const contextI18n = useI18n(handle)
  const options = () => ({ ...handle.props, i18n: handle.props.i18n ?? contextI18n() })
  let state = initialChartShapeState
  let view = create(options(), handle.id)
  let controller: ChartShapeController | undefined

  const bind = ref((node: HTMLElement, signal: AbortSignal) => {
    const current = new ChartShapeController(node, () => view, {
      onStateChange: next => {
        state = next
        if (!handle.signal.aborted) void handle.update()
      },
      onPausedChange: paused => handle.props.onPausedChange?.(paused),
      onExport: (format, filename) => handle.props.onExport?.(format, filename),
    }, state.paused)
    controller = current
    signal.addEventListener('abort', () => {
      current.dispose()
      if (controller === current) controller = undefined
    }, { once: true })
  })

  return () => {
    const props = handle.props
    view = create(options(), handle.id, state.width, state.zoom, view.memory, state.paused)
    // The controller may change the state again, which has to wait for this render.
    handle.queueTask(() => controller?.sync())

    const point = view.point(state.index)
    const active = isPointShown(view, state)
    const toolbar = chartToolbar(view, state)

    return (
      <figure
        class={cls('chart', props.class)}
        data-type={view.type}
        data-zoomable={view.toolbar.zoomable ? '' : undefined}
        aria-labelledby={view.titleId}
        aria-describedby={view.description ? view.descriptionId : undefined}
        mix={[bind, props.mix]}
      >
        <figcaption class="chart-caption" data-hidden={view.hideLabel ? '' : undefined}>
          <span class="chart-title" id={view.titleId}>{view.label}</span>
          {view.description && <span class="chart-description" id={view.descriptionId}>{view.description}</span>}
        </figcaption>
        {toolbar && (
          <div class="chart-toolbar" role="group" aria-label={toolbar.name}>
            {toolbar.actions.map(({ action, text, label, disabled }) => (
              <button
                key={action}
                type="button"
                class="chart-action"
                data-chart-action={action}
                aria-label={label}
                aria-disabled={disabled ? 'true' : undefined}
              >
                {text}
              </button>
            ))}
            {toolbar.badges.map(text => <span key={`badge-${text}`} class="chart-badge">{text}</span>)}
          </div>
        )}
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
            role={view.imageHidden ? undefined : 'img'}
            aria-label={view.imageHidden ? undefined : view.imageLabel}
            aria-hidden={view.imageHidden ? 'true' : undefined}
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
            {view.axis.map(({ key, x, y, text, anchor, role }) => (
              <text key={`axis-${key}`} class="chart-axis" x={x} y={y} text-anchor={anchor} data-role={role}>{text}</text>
            ))}
            {view.shapeLabels.map(({ key, x, y, text, anchor, role }) => (
              <text key={`label-${key}`} class="chart-shape-label" data-role={role} x={x} y={y} text-anchor={anchor}>{text}</text>
            ))}
          </svg>
          {view.empty && <p class="chart-empty">{view.empty}</p>}
          {view.center && !active && (
            <div class="chart-center" aria-hidden="true">
              <span class="chart-center-value">{view.center.value}</span>
              <span class="chart-center-label">{view.center.label}</span>
            </div>
          )}
          <input
            key="cursor"
            class="chart-cursor"
            type="range"
            form=""
            min={0}
            max={view.lastIndex}
            step={1}
            value={String(Math.min(state.index, view.lastIndex))}
            tabIndex={view.explorable && view.count > 0 ? undefined : -1}
            aria-hidden={view.explorable ? undefined : 'true'}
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
        <p class="chart-live-status" role="status" data-failed={state.failed ? '' : undefined}>{state.announcement}</p>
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
