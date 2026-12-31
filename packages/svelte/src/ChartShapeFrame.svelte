<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import type { HTMLAttributes } from 'svelte/elements'
  import { ChartShapeController, chartToolbar, cls, initialChartShapeState, isPointShown } from '@umstack/core'
  import type {
    ChartExportFormat, ChartShapeMark, ChartShapeState, ChartShapeView, ChartZoomViewport, LiveChartMemory,
  } from '@umstack/core'

  let {
    create,
    onPausedChange,
    onExport,
    class: className,
    ...rest
  }: HTMLAttributes<HTMLElement> & {
    create: (id: string, width?: number, zoom?: ChartZoomViewport, memory?: LiveChartMemory, paused?: boolean) => ChartShapeView
    onPausedChange?: (paused: boolean) => void
    onExport?: (format: ChartExportFormat, filename: string) => void
  } = $props()

  const id = $props.id()
  let root: HTMLElement
  let chart = $state.raw<ChartShapeState>(initialChartShapeState)
  let memory: LiveChartMemory | undefined
  let controller: ChartShapeController | undefined

  // Reading a value moves through the state on every pointer event; only these fields change the drawing.
  const width = $derived(chart.width)
  const zoom = $derived(chart.zoom)
  const paused = $derived(chart.paused)
  const view = $derived.by(() => {
    const next = create(id, width, zoom, memory, paused)
    memory = next.memory
    return next
  })
  const point = $derived(view.point(chart.index))
  const active = $derived(isPointShown(view, chart))
  const toolbar = $derived(chartToolbar(view, chart))

  onMount(() => {
    controller = new ChartShapeController(root, () => view, {
      onStateChange: next => { chart = next },
      onPausedChange: next => onPausedChange?.(next),
      onExport: (format, filename) => onExport?.(format, filename),
    })
    return () => {
      controller?.dispose()
      controller = undefined
    }
  })
  $effect(() => {
    void view
    untrack(() => controller?.sync())
  })
</script>

{#snippet paths(marks: ChartShapeMark[])}
  {#each marks as mark (mark.key)}
    <path class="chart-mark" data-kind={mark.kind} data-color={mark.color} data-level={mark.level} d={mark.d} fill={mark.fill} />
  {/each}
{/snippet}

{#snippet symbol(marks: ChartShapeMark[])}
  <svg class="chart-key" viewBox="0 0 16 16" aria-hidden="true">
    {#each marks as mark (mark.key)}
      <path class="chart-mark" data-kind={mark.kind} data-color={mark.color} data-level={mark.level} d={mark.d} fill={mark.fill} />
    {/each}
  </svg>
{/snippet}

<figure
  {...rest}
  bind:this={root}
  class={cls('chart', className as string | undefined)}
  data-type={view.type}
  data-zoomable={view.toolbar.zoomable ? '' : undefined}
  aria-labelledby={view.titleId}
  aria-describedby={view.description ? view.descriptionId : undefined}
>
  <figcaption class="chart-caption" data-hidden={view.hideLabel ? '' : undefined}>
    <span class="chart-title" id={view.titleId}>{view.label}</span>
    {#if view.description}<span class="chart-description" id={view.descriptionId}>{view.description}</span>{/if}
  </figcaption>
  {#if toolbar}
    <div class="chart-toolbar" role="group" aria-label={toolbar.name}>
      {#each toolbar.actions as { action, text, label, disabled } (action)}
        <button
          type="button"
          class="chart-action"
          data-chart-action={action}
          aria-label={label}
          aria-disabled={disabled || undefined}
        >{text}</button>
      {/each}
      {#each toolbar.badges as text (text)}<span class="chart-badge">{text}</span>{/each}
    </div>
  {/if}
  <div class="chart-plot" dir="ltr">
    {#if view.meter}
      <meter
        class="chart-meter-native"
        min={view.meter.min}
        max={view.meter.max}
        value={view.meter.value}
        aria-label={view.meter.label}
        aria-valuetext={view.meter.valueText}
      >{view.meter.valueText}</meter>
    {/if}
    <svg
      class="chart-image"
      role={view.imageHidden ? undefined : 'img'}
      aria-label={view.imageHidden ? undefined : view.imageLabel}
      aria-hidden={view.imageHidden || undefined}
      viewBox={view.viewBox}
      width={view.width}
      height={view.height}
    >
      {#if view.patterns.length}
        <defs>
          {#each view.patterns as pattern (pattern.id)}
            <pattern id={pattern.id} width={pattern.size} height={pattern.size} patternUnits="userSpaceOnUse">
              <path class="chart-texture" d={pattern.d} />
            </pattern>
          {/each}
        </defs>
      {/if}
      {#if active && point.highlight}<path class="chart-highlight" d={point.highlight} />{/if}
      {#each view.grid as line (line.key)}
        <path class="chart-grid" data-baseline={line.baseline ? '' : undefined} d={line.d} />
      {/each}
      {@render paths(view.marks)}
      {#if active}{@render paths(point.marks)}{/if}
      {#each view.axis as label (label.key)}
        <text class="chart-axis" x={label.x} y={label.y} text-anchor={label.anchor} data-role={label.role}>{label.text}</text>
      {/each}
      {#each view.shapeLabels as label (label.key)}
        <text class="chart-shape-label" data-role={label.role} x={label.x} y={label.y} text-anchor={label.anchor}>{label.text}</text>
      {/each}
    </svg>
    {#if view.empty}<p class="chart-empty">{view.empty}</p>{/if}
    {#if view.center && !active}
      <div class="chart-center" aria-hidden="true">
        <span class="chart-center-value">{view.center.value}</span>
        <span class="chart-center-label">{view.center.label}</span>
      </div>
    {/if}
    <input
      class="chart-cursor"
      type="range"
      form=""
      min={0}
      max={view.lastIndex}
      step={1}
      value={Math.min(chart.index, view.lastIndex)}
      tabindex={view.explorable && view.count > 0 ? undefined : -1}
      aria-hidden={view.explorable ? undefined : true}
      aria-label={view.exploreLabel}
      aria-valuetext={point.valueText}
    />
    {#if active}
      <div class="chart-tooltip" data-side={point.side} style:left={point.left} style:top={point.top} aria-hidden="true">
        <span class="chart-tooltip-title">{point.title}</span>
        {#each point.rows as row (row.key)}
          <span class="chart-tooltip-row">
            {#if row.marks.length}{@render symbol(row.marks)}{/if}
            <span class="chart-tooltip-value">{row.value}</span>
            <span class="chart-tooltip-label">{row.label}</span>
          </span>
        {/each}
      </div>
    {/if}
  </div>
  {#if view.legend.length}
    <ul class="chart-legend" role="list">
      {#each view.legend as item (item.key)}
        <li class="chart-legend-item">
          {@render symbol(item.marks)}
          <span class="chart-legend-label">{item.label}</span>
          {#if item.value !== undefined}<span class="chart-legend-value">{item.value}</span>{/if}
        </li>
      {/each}
    </ul>
  {/if}
  {#if view.table}
    <details class="chart-data">
      <summary class="chart-data-toggle">{view.tableLabel}</summary>
      <!-- svelte-ignore a11y_no_noninteractive_tabindex (a scrollable table needs keyboard access) -->
      <div class="chart-data-scroll" role="group" aria-label={view.table.caption} tabindex="0">
        <table class="chart-table">
          <caption>{view.table.caption}</caption>
          <thead>
            <tr>{#each view.table.columns as column, index (index)}<th scope="col">{column}</th>{/each}</tr>
          </thead>
          <tbody>
            {#each view.table.rows as row (row.key)}
              <tr>
                <th scope="row">{row.header}</th>
                {#each row.cells as cell, index (index)}<td>{cell}</td>{/each}
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </details>
  {/if}
  <p class="chart-live-status" role="status" data-failed={chart.failed ? '' : undefined}>{chart.announcement}</p>
</figure>
