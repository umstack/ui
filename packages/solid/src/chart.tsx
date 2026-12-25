import { createMemo, createSignal, createUniqueId, For, merge, omit, onSettled, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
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
  ChartState,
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

type FigureProps = Omit<
  JSX.HTMLAttributes<HTMLElement>,
  'children' | 'class' | 'color' | 'ref' | 'aria-label' | 'aria-labelledby' | 'aria-describedby'
> & { class?: string }
export type LineChartProps = LineChartOptions & FigureProps
export type BarChartProps = BarChartOptions & FigureProps
export type AreaChartProps = AreaChartOptions & FigureProps
export type ComboChartProps = ComboChartOptions & FigureProps
export type SmallMultiplesProps = SmallMultiplesOptions & FigureProps
export type DonutChartProps = DonutChartOptions & FigureProps
export type HeatmapProps = HeatmapOptions & FigureProps
export type CalendarHeatmapProps = CalendarHeatmapOptions & FigureProps
export type SparklineProps = SparklineOptions & Omit<JSX.HTMLAttributes<HTMLDivElement>, 'children' | 'class' | 'color'> & { class?: string }

/** Lines over ordered categories. */
export function LineChart(props: LineChartProps) {
  const contextI18n = useI18n()
  const rest = omit(props, 'categories', 'series', 'height', 'zeroBaseline', 'min', 'max', 'targets', 'ranges', 'comparison', 'hideLegend')
  const options = merge(props, {
    get locale() { return props.locale ?? (props.i18n ?? contextI18n()).locale },
    get i18n() { return props.i18n ?? contextI18n() },
  })
  return <ChartFrame create={(id, width) => lineChartView(options, id, width)} rest={rest} />
}

/** Grouped, stacked, or 100%-stacked columns that compare series per category. */
export function BarChart(props: BarChartProps) {
  const contextI18n = useI18n()
  const rest = omit(props, 'categories', 'series', 'height', 'layout', 'min', 'max', 'targets', 'ranges', 'comparison', 'hideLegend')
  const options = merge(props, {
    get locale() { return props.locale ?? (props.i18n ?? contextI18n()).locale },
    get i18n() { return props.i18n ?? contextI18n() },
  })
  return <ChartFrame create={(id, width) => barChartView(options, id, width)} rest={rest} />
}

/** Single or stacked areas over ordered categories. */
export function AreaChart(props: AreaChartProps) {
  const contextI18n = useI18n()
  const rest = omit(props, 'categories', 'series', 'height', 'stacked', 'zeroBaseline', 'min', 'max', 'targets', 'ranges', 'comparison', 'hideLegend')
  const options = merge(props, {
    get locale() { return props.locale ?? (props.i18n ?? contextI18n()).locale },
    get i18n() { return props.i18n ?? contextI18n() },
  })
  return <ChartFrame create={(id, width) => areaChartView(options, id, width)} rest={rest} />
}

/** Bars and lines in one chart, with one axis by default and an optional clearly labelled second axis. */
export function ComboChart(props: ComboChartProps) {
  const contextI18n = useI18n()
  const rest = omit(
    props,
    'categories', 'series', 'height', 'barLayout', 'zeroBaseline', 'secondaryZeroBaseline',
    'primaryAxisLabel', 'secondaryAxisLabel', 'formatSecondaryValue', 'min', 'max',
    'secondaryMin', 'secondaryMax', 'targets', 'ranges', 'comparison', 'hideLegend',
  )
  const options = merge(props, {
    get locale() { return props.locale ?? (props.i18n ?? contextI18n()).locale },
    get i18n() { return props.i18n ?? contextI18n() },
  })
  return <ChartFrame create={(id, width) => comboChartView(options, id, width)} rest={rest} />
}

/** Several small charts sharing one value scale. */
export function SmallMultiples(props: SmallMultiplesProps) {
  const contextI18n = useI18n()
  const id = createUniqueId()
  const attributes = omit(
    props,
    'type', 'categories', 'panels', 'layout', 'stacked', 'zeroBaseline', 'height', 'minPanelWidth',
    'min', 'max', 'targets', 'ranges', 'label', 'description', 'hideLabel', 'locale', 'i18n', 'formatValue', 'labels', 'class',
  )
  const options = merge(props, {
    get locale() { return props.locale ?? (props.i18n ?? contextI18n()).locale },
    get i18n() { return props.i18n ?? contextI18n() },
  })
  const view = createMemo(() => smallMultiplesView(options, id))
  return (
    <section
      {...attributes}
      class={cls('chart-multiples', props.class)}
      aria-labelledby={view().titleId}
      aria-describedby={view().description ? view().descriptionId : undefined}
    >
      <div class="chart-caption" data-hidden={view().hideLabel ? '' : undefined}>
        <span class="chart-title" id={view().titleId}>{view().label}</span>
        <Show when={view().description}>
          <span class="chart-description" id={view().descriptionId}>{view().description}</span>
        </Show>
      </div>
      <Show when={view().patterns.length > 0}>
        <svg class="chart-defs" aria-hidden="true">
          <defs>
            <For each={view().patterns}>
              {pattern => (
                <pattern id={pattern.id} width={pattern.size} height={pattern.size} patternUnits="userSpaceOnUse">
                  <path class="chart-texture" d={pattern.d} />
                </pattern>
              )}
            </For>
          </defs>
        </svg>
      </Show>
      <Show when={view().legend.length > 0}><Legend items={view().legend} /></Show>
      <Show
        when={!view().empty}
        fallback={<p class="chart-multiples-empty">{view().empty}</p>}
      >
        <div class="chart-multiples-grid" style={{ '--chart-panel-min': `${view().minPanelWidth}px` }}>
          {/* Every change makes new panel objects; the key keeps the chart, with its focus and open table. */}
          <For each={view().panels} keyed={panel => panel.key}>
            {panel => <ChartFrame create={(panelId, width) => panel().create(panelId, width)} rest={{ label: '' }} />}
          </For>
        </div>
      </Show>
    </section>
  )
}

/** Shares of a total. */
export function DonutChart(props: DonutChartProps) {
  const contextI18n = useI18n()
  const rest = omit(props, 'items', 'size', 'hideTotal')
  const options = merge(props, {
    get locale() { return props.locale ?? (props.i18n ?? contextI18n()).locale },
    get i18n() { return props.i18n ?? contextI18n() },
  })
  return <ChartFrame create={id => donutChartView(options, id)} rest={rest} />
}

/** Rows by columns colored by value, such as weekdays by hours. */
export function Heatmap(props: HeatmapProps) {
  const contextI18n = useI18n()
  const rest = omit(props, 'rows', 'columns', 'values', 'color', 'min', 'max', 'rowHeight')
  const options = merge(props, {
    get locale() { return props.locale ?? (props.i18n ?? contextI18n()).locale },
    get i18n() { return props.i18n ?? contextI18n() },
  })
  return <ChartFrame create={(id, width) => heatmapView(options, id, width)} rest={rest} />
}

/** Days of a year or another period colored by value. */
export function CalendarHeatmap(props: CalendarHeatmapProps) {
  const contextI18n = useI18n()
  const rest = omit(props, 'items', 'year', 'start', 'end', 'firstDayOfWeek', 'color', 'min', 'max', 'rowHeight')
  const options = merge(props, {
    get locale() { return props.locale ?? (props.i18n ?? contextI18n()).locale },
    get i18n() { return props.i18n ?? contextI18n() },
  })
  return <ChartFrame create={(id, width) => calendarHeatmapView(options, id, width)} rest={rest} />
}

/** Word-sized trend for a table cell or card. */
export function Sparkline(props: SparklineProps) {
  const contextI18n = useI18n()
  const attributes = omit(
    props,
    'label', 'values', 'categories', 'variant', 'color', 'min', 'max', 'dataTable', 'locale', 'formatValue', 'labels', 'class',
  )
  const options = merge(props, {
    get locale() { return props.locale ?? contextI18n().locale },
    get i18n() { return contextI18n() },
  })
  const view = createMemo(() => sparklineView(options))
  return (
    <div {...attributes} class={cls('sparkline', props.class)}>
      <svg class="sparkline-image" role="img" aria-label={view().imageLabel} viewBox={view().viewBox} preserveAspectRatio="none">
        <Marks marks={view().marks} />
      </svg>
      <Show when={view().empty}><span class="sparkline-empty" aria-hidden="true">{view().empty}</span></Show>
      <Show when={view().table}>{table => <DataTable label={view().tableLabel} table={table()} />}</Show>
    </div>
  )
}

function ChartFrame(props: { create: (id: string, width?: number) => ChartView; rest: ChartOptions & FigureProps }) {
  const id = createUniqueId()
  const attributes = omit(props.rest, 'label', 'description', 'hideLabel', 'locale', 'i18n', 'formatValue', 'labels', 'class')
  const [state, setState] = createSignal<ChartState>(initialChartState)
  const width = createMemo(() => state().width)
  const view = createMemo(() => props.create(id, width()))
  const point = createMemo(() => view().point(state().index))
  const active = createMemo(() => state().active && view().count > 0)
  let root!: HTMLElement
  onSettled(() => {
    const controller = untrack(() => new ChartController(root, () => untrack(view), next => { setState(next) }))
    return () => controller.dispose()
  })

  return (
    <figure
      {...attributes}
      ref={node => { root = node }}
      class={cls('chart', props.rest.class)}
      data-type={view().type}
      aria-labelledby={view().titleId}
      aria-describedby={view().description ? view().descriptionId : undefined}
    >
      <figcaption class="chart-caption" data-hidden={view().hideLabel ? '' : undefined}>
        <span class="chart-title" id={view().titleId}>{view().label}</span>
        <Show when={view().description}>
          <span class="chart-description" id={view().descriptionId}>{view().description}</span>
        </Show>
      </figcaption>
      <div class="chart-plot" dir="ltr">
        <svg
          class="chart-image"
          role="img"
          aria-label={view().imageLabel}
          viewBox={`0 0 ${view().width} ${view().height}`}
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
          <Show when={active()}><path class="chart-highlight" d={point().highlight} /></Show>
          <For each={view().grid}>
            {line => <path class="chart-grid" data-baseline={line.baseline ? '' : undefined} d={line.d} />}
          </For>
          <Marks marks={view().marks} />
          <Show when={active()}><Marks marks={point().marks} /></Show>
          <For each={view().axis}>
            {label => <text class="chart-axis" x={label.x} y={label.y} text-anchor={label.anchor} data-role={label.role}>{label.text}</text>}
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
        {/* An empty form owner keeps the control out of submission, reset, and validation. */}
        <input
          class="chart-cursor"
          type="range"
          form=""
          min={0}
          max={view().lastIndex}
          step={1}
          value={Math.min(state().index, view().lastIndex)}
          tabindex={view().count > 0 ? undefined : -1}
          aria-label={view().exploreLabel}
          aria-valuetext={point().valueText}
        />
        <Show when={active()}>
          <div class="chart-tooltip" data-side={point().side} style={{ left: point().left, top: point().top }} aria-hidden="true">
            <span class="chart-tooltip-title">{point().title}</span>
            <For each={point().rows}>
              {row => (
                <span class="chart-tooltip-row">
                  <KeySymbol marks={row.marks} />
                  <span class="chart-tooltip-value">{row.value}</span>
                  <span class="chart-tooltip-label">{row.label}</span>
                </span>
              )}
            </For>
          </div>
        </Show>
      </div>
      <Show when={view().legend.length > 0}><Legend items={view().legend} /></Show>
      <Show when={view().table}>{table => <DataTable label={view().tableLabel} table={table()} />}</Show>
    </figure>
  )
}

function Marks(props: { marks: ChartMark[] }) {
  return (
    <For each={props.marks}>
      {mark => <path class="chart-mark" data-kind={mark.kind} data-color={mark.color} data-level={mark.level} d={mark.d} fill={mark.fill} />}
    </For>
  )
}

function KeySymbol(props: { marks: ChartMark[] }) {
  return <svg class="chart-key" viewBox="0 0 16 16" aria-hidden="true"><Marks marks={props.marks} /></svg>
}

function Legend(props: { items: ChartKey[] }) {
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

function DataTable(props: { label: string; table: ChartTable }) {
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
            {/* Rows and cells stay in place when data or width change, so a reading position is kept. */}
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
