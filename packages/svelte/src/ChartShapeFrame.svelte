<script lang="ts">
  import { onMount } from 'svelte'
  import type { HTMLAttributes } from 'svelte/elements'
  import { ChartShapeController, cls, initialChartShapeState, isZoomed, zoomPercent } from '@umstack/core'
  import type { ChartShapeMark, ChartShapeState, ChartShapeView, ChartZoomViewport } from '@umstack/core'

  let {
    create,
    paused,
    onPausedChange,
    onExport,
    class: className,
    ...rest
  }: HTMLAttributes<HTMLElement> & {
    create: (id: string, width?: number, zoom?: ChartZoomViewport, previousDomain?: readonly [number, number]) => ChartShapeView
    paused?: boolean
    onPausedChange?: (paused: boolean) => void
    onExport?: (format: 'svg' | 'png' | 'csv', filename: string) => void
  } = $props()

  const id = $props.id()
  let root: HTMLElement
  let chart = $state.raw<ChartShapeState>(initialChartShapeState)
  let previousDomain: readonly [number, number] | undefined
  let controller: ChartShapeController | undefined

  const view = $derived.by(() => {
    const next = create(id, chart.width, chart.zoom, previousDomain)
    if (next.domain) previousDomain = next.domain
    return next
  })
  const point = $derived(view.point(chart.index))
  const active = $derived(chart.active && view.count > 0)
  const zoomed = $derived(isZoomed(chart.zoom))
  const effectivePaused = $derived(paused ?? chart.paused)
  const showToolbar = $derived(view.toolbar.zoomable || view.toolbar.exportable || view.toolbar.live)

  $effect(() => {
    void view
    controller?.syncZoomController()
  })

  $effect(() => {
    if (paused !== undefined) controller?.syncPaused(paused)
  })

  onMount(() => {
    controller = new ChartShapeController(root, () => view, {
      onStateChange: next => { chart = next },
      onPausedChange: next => onPausedChange?.(next),
      onExport: (format, filename) => onExport?.(format, filename),
    })
    if (paused !== undefined) controller.syncPaused(paused)
    return () => {
      controller?.dispose()
      controller = undefined
    }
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
  data-zoomable={view.toolbar.zoomable ? 'true' : undefined}
  aria-labelledby={view.titleId}
  aria-describedby={view.description ? view.descriptionId : undefined}
>
  <figcaption class="chart-caption" data-hidden={view.hideLabel ? '' : undefined}>
    <span class="chart-title" id={view.titleId}>{view.label}</span>
    {#if view.description}<span class="chart-description" id={view.descriptionId}>{view.description}</span>{/if}
  </figcaption>
  {#if showToolbar}
    <div class="chart-toolbar" role="toolbar" aria-label={view.label}>
      {#if view.toolbar.live}
        <button
          type="button"
          class="chart-action"
          data-chart-action="toggle-pause"
          aria-pressed={effectivePaused ? 'true' : 'false'}
        >{effectivePaused ? view.toolbar.labels.resume : view.toolbar.labels.pause}</button>
      {/if}
      {#if view.toolbar.zoomable}
        <button type="button" class="chart-action" data-chart-action="zoom-in" aria-label={view.toolbar.labels.zoomIn}>+</button>
        <button type="button" class="chart-action" data-chart-action="zoom-out" aria-label={view.toolbar.labels.zoomOut} disabled={!zoomed}>−</button>
        <button type="button" class="chart-action" data-chart-action="zoom-reset" disabled={!zoomed}>{view.toolbar.labels.zoomReset}</button>
        {#if zoomed}<span class="chart-zoom-badge" aria-hidden="true">{zoomPercent(chart.zoom)}%</span>{/if}
      {/if}
      {#if view.toolbar.exportable}
        <button type="button" class="chart-action" data-chart-action="export-svg">{view.toolbar.labels.exportSvg}</button>
        <button type="button" class="chart-action" data-chart-action="export-png">{view.toolbar.labels.exportPng}</button>
        {#if view.table}<button type="button" class="chart-action" data-chart-action="export-csv">{view.toolbar.labels.exportCsv}</button>{/if}
      {/if}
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
      role="img"
      aria-label={view.imageLabel}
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
        <text class="chart-axis" x={label.x} y={label.y} text-anchor={label.anchor}>{label.text}</text>
      {/each}
      {#each view.shapeLabels as label (label.key)}
        <text class="chart-shape-label" data-role={label.role} x={label.x} y={label.y} text-anchor={label.anchor}>{label.text}</text>
      {/each}
    </svg>
    {#if view.empty}<p class="chart-empty">{view.empty}</p>{/if}
    <input
      class="chart-cursor"
      type="range"
      form=""
      min={0}
      max={view.lastIndex}
      step={1}
      value={Math.min(chart.index, view.lastIndex)}
      tabindex={view.count > 0 ? undefined : -1}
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
  <p class="chart-live-status" role="status" aria-live="polite">{chart.announcement}</p>
</figure>
