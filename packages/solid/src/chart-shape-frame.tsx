import { createEffect, createMemo, createSignal, createUniqueId, For, omit, onSettled, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { ChartShapeController, chartToolbar, cls, initialChartShapeState, isPointShown } from '@umstack/core'
import type {
  ChartExportFormat,
  ChartShapeKey,
  ChartShapeMark,
  ChartShapeOptions,
  ChartShapeState,
  ChartShapeView,
  ChartTable,
  ChartZoomViewport,
  ChartZoomableOptions,
  LiveChartMemory,
} from '@umstack/core'

export type ShapeFigureProps = Omit<
  JSX.HTMLAttributes<HTMLElement>,
  'children' | 'class' | 'color' | 'ref' | 'aria-label' | 'aria-labelledby' | 'aria-describedby'
> & {
  class?: string
  onExport?: (format: ChartExportFormat, filename: string) => void
}

export function ChartShapeFrame(props: {
  create: (id: string, width?: number, zoom?: ChartZoomViewport, memory?: LiveChartMemory, paused?: boolean) => ChartShapeView
  rest: Omit<ChartShapeOptions & ChartZoomableOptions, 'labels'> & { labels?: unknown } & ShapeFigureProps
  onPausedChange?: (paused: boolean) => void
}) {
  const id = createUniqueId()
  const attributes = omit(
    props.rest,
    'label', 'description', 'hideLabel', 'locale', 'formatValue', 'labels', 'i18n',
    'zoomable', 'zoomOptions', 'exportable', 'exportFilename', 'class', 'onExport',
  )
  const [state, setState] = createSignal<ChartShapeState>(initialChartShapeState)
  // Reading a value moves through `state` on every pointer event; only these fields change the drawing.
  const width = createMemo(() => state().width)
  const zoom = createMemo(() => state().zoom)
  const paused = createMemo(() => state().paused)
  const view = createMemo<ChartShapeView>(previous => props.create(id, width(), zoom(), previous?.memory, paused()))
  const point = createMemo(() => view().point(state().index))
  const active = createMemo(() => isPointShown(view(), state()))
  const toolbar = createMemo(() => chartToolbar(view(), state()))

  let root!: HTMLElement
  let controller: ChartShapeController | undefined
  onSettled(() => {
    controller = untrack(() => new ChartShapeController(root, () => untrack(view), {
      onStateChange: next => { setState(next) },
      onPausedChange: next => props.onPausedChange?.(next),
      onExport: (format, filename) => props.rest.onExport?.(format, filename),
    }))
    return () => {
      controller?.dispose()
      controller = undefined
    }
  })
  createEffect(view, () => { controller?.sync() })

  return (
    <figure
      {...attributes}
      ref={node => { root = node }}
      class={cls('chart', props.rest.class)}
      data-type={view().type}
      data-zoomable={view().toolbar.zoomable ? '' : undefined}
      aria-labelledby={view().titleId}
      aria-describedby={view().description ? view().descriptionId : undefined}
    >
      <figcaption class="chart-caption" data-hidden={view().hideLabel ? '' : undefined}>
        <span class="chart-title" id={view().titleId}>{view().label}</span>
        <Show when={view().description}>
          <span class="chart-description" id={view().descriptionId}>{view().description}</span>
        </Show>
      </figcaption>
      <Show when={toolbar()}>
        {bar => (
          <div class="chart-toolbar" role="group" aria-label={bar().name}>
            <For each={bar().actions} keyed={item => item.action}>
              {item => (
                <button
                  type="button"
                  class="chart-action"
                  data-chart-action={item().action}
                  aria-label={item().label}
                  aria-disabled={item().disabled ? 'true' : undefined}
                >
                  {item().text}
                </button>
              )}
            </For>
            <For each={bar().badges} keyed={false}>{text => <span class="chart-badge">{text()}</span>}</For>
          </div>
        )}
      </Show>
      <div class="chart-plot" dir="ltr">
        <Show when={view().meter}>
          {meter => (
            <meter
              class="chart-meter-native"
              min={meter().min}
              max={meter().max}
              value={meter().value}
              aria-label={meter().label}
              aria-valuetext={meter().valueText}
            >
              {meter().valueText}
            </meter>
          )}
        </Show>
        <svg
          class="chart-image"
          role={view().imageHidden ? undefined : 'img'}
          aria-label={view().imageHidden ? undefined : view().imageLabel}
          aria-hidden={view().imageHidden ? 'true' : undefined}
          viewBox={view().viewBox}
          width={view().width}
          height={view().height}
        >
          <defs>
            <For each={view().patterns}>
              {pattern => (
                <pattern id={pattern.id} width={pattern.size} height={pattern.size} patternUnits="userSpaceOnUse">
                  <path class="chart-texture" d={pattern.d} />
                </pattern>
              )}
            </For>
          </defs>
          <Show when={active() && point().highlight}>
            <path class="chart-highlight" d={point().highlight} />
          </Show>
          <For each={view().grid}>
            {line => <path class="chart-grid" data-baseline={line.baseline ? '' : undefined} d={line.d} />}
          </For>
          <ShapeMarks marks={view().marks} />
          <Show when={active()}><ShapeMarks marks={point().marks} /></Show>
          <For each={view().axis}>
            {label => <text class="chart-axis" x={label.x} y={label.y} text-anchor={label.anchor} data-role={label.role}>{label.text}</text>}
          </For>
          <For each={view().shapeLabels}>
            {label => <text class="chart-shape-label" data-role={label.role} x={label.x} y={label.y} text-anchor={label.anchor}>{label.text}</text>}
          </For>
        </svg>
        <Show when={view().empty}><p class="chart-empty">{view().empty}</p></Show>
        <Show when={!active() && view().center}>
          {center => (
            <div class="chart-center" aria-hidden="true">
              <span class="chart-center-value">{center().value}</span>
              <span class="chart-center-label">{center().label}</span>
            </div>
          )}
        </Show>
        <input
          class="chart-cursor"
          type="range"
          form=""
          min={0}
          max={view().lastIndex}
          step={1}
          value={Math.min(state().index, view().lastIndex)}
          tabindex={view().explorable && view().count > 0 ? undefined : -1}
          aria-hidden={view().explorable ? undefined : 'true'}
          aria-label={view().exploreLabel}
          aria-valuetext={point().valueText}
        />
        <Show when={active()}>
          <div class="chart-tooltip" data-side={point().side} style={{ left: point().left, top: point().top }} aria-hidden="true">
            <span class="chart-tooltip-title">{point().title}</span>
            <For each={point().rows}>
              {row => (
                <span class="chart-tooltip-row">
                  <Show when={row.marks.length > 0}><KeySymbol marks={row.marks} /></Show>
                  <span class="chart-tooltip-value">{row.value}</span>
                  <span class="chart-tooltip-label">{row.label}</span>
                </span>
              )}
            </For>
          </div>
        </Show>
      </div>
      <Show when={view().legend.length > 0}><ShapeLegend items={view().legend} /></Show>
      <Show when={view().table}>{table => <ShapeDataTable label={view().tableLabel} table={table()} />}</Show>
      <p class="chart-live-status" role="status" data-failed={state().failed ? '' : undefined}>{state().announcement}</p>
    </figure>
  )
}

function ShapeMarks(props: { marks: ChartShapeMark[] }) {
  return (
    <For each={props.marks}>
      {mark => <path class="chart-mark" data-kind={mark.kind} data-color={mark.color} data-level={mark.level} d={mark.d} fill={mark.fill} />}
    </For>
  )
}

function KeySymbol(props: { marks: ChartShapeMark[] }) {
  return <svg class="chart-key" viewBox="0 0 16 16" aria-hidden="true"><ShapeMarks marks={props.marks} /></svg>
}

function ShapeLegend(props: { items: ChartShapeKey[] }) {
  return (
    <ul class="chart-legend" role="list">
      <For each={props.items}>
        {item => (
          <li class="chart-legend-item">
            <KeySymbol marks={item.marks} />
            <span class="chart-legend-label">{item.label}</span>
            <Show when={item.value !== undefined}>{' '}<span class="chart-legend-value">{item.value}</span></Show>
          </li>
        )}
      </For>
    </ul>
  )
}

function ShapeDataTable(props: { label: string; table: ChartTable }) {
  return (
    <details class="chart-data">
      <summary class="chart-data-toggle">{props.label}</summary>
      <div class="chart-data-scroll" role="group" aria-label={props.table.caption} tabindex={0}>
        <table class="chart-table">
          <caption>{props.table.caption}</caption>
          <thead>
            <tr><For each={props.table.columns}>{column => <th scope="col">{column}</th>}</For></tr>
          </thead>
          <tbody>
            <For each={props.table.rows} keyed={false}>
              {row => (
                <tr>
                  <th scope="row">{row().header}</th>
                  <For each={row().cells} keyed={false}>{cell => <td>{cell()}</td>}</For>
                </tr>
              )}
            </For>
          </tbody>
        </table>
      </div>
    </details>
  )
}
