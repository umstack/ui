<script lang="ts">
  import { onMount } from 'svelte'
  import type { HTMLAttributes } from 'svelte/elements'
  import { ChartController, cls, initialChartState } from '@umstack/core'
  import type { ChartMark, ChartState, ChartView } from '@umstack/core'
  import '@umstack/core/css/chart'

  let { create, class: className, ...rest }: HTMLAttributes<HTMLElement> & {
    create: (id: string, width?: number) => ChartView
  } = $props()
  const id = $props.id()
  let root: HTMLElement
  let chart = $state.raw<ChartState>(initialChartState)
  const width = $derived(chart.width)
  const view = $derived(create(id, width))
  const point = $derived(view.point(chart.index))
  const active = $derived(chart.active && view.count > 0)
  onMount(() => {
    const controller = new ChartController(root, () => view, next => { chart = next })
    return () => controller.dispose()
  })
</script>

{#snippet paths(marks: ChartMark[])}
  {#each marks as mark (mark.key)}
    <path class="chart-mark" data-kind={mark.kind} data-color={mark.color} d={mark.d} fill={mark.fill} />
  {/each}
{/snippet}

{#snippet symbol(marks: ChartMark[])}
  <svg class="chart-key" viewBox="0 0 16 16" aria-hidden="true">
    {#each marks as mark (mark.key)}
      <path class="chart-mark" data-kind={mark.kind} data-color={mark.color} d={mark.d} fill={mark.fill} />
    {/each}
  </svg>
{/snippet}

<figure
  {...rest}
  bind:this={root}
  class={cls('chart', className as string | undefined)}
  data-type={view.type}
  aria-labelledby={view.titleId}
  aria-describedby={view.description ? view.descriptionId : undefined}
>
  <figcaption class="chart-caption" data-hidden={view.hideLabel ? '' : undefined}>
    <span class="chart-title" id={view.titleId}>{view.label}</span>
    {#if view.description}<span class="chart-description" id={view.descriptionId}>{view.description}</span>{/if}
  </figcaption>
  <div class="chart-plot" dir="ltr">
    <svg
      class="chart-image"
      role="img"
      aria-label={view.imageLabel}
      viewBox={`0 0 ${view.width} ${view.height}`}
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
      {#if active}<path class="chart-highlight" d={point.highlight} />{/if}
      {#each view.grid as line (line.key)}
        <path class="chart-grid" data-baseline={line.baseline ? '' : undefined} d={line.d} />
      {/each}
      {@render paths(view.marks)}
      {#if active}{@render paths(point.marks)}{/if}
      {#each view.axis as label (label.key)}
        <text class="chart-axis" x={label.x} y={label.y} text-anchor={label.anchor}>{label.text}</text>
      {/each}
    </svg>
    {#if view.empty}<p class="chart-empty">{view.empty}</p>{/if}
    {#if view.center && !active}
      <div class="chart-center" aria-hidden="true">
        <span class="chart-center-value">{view.center.value}</span>
        <span class="chart-center-label">{view.center.label}</span>
      </div>
    {/if}
    <!-- An empty form owner keeps the control out of submission, reset, and validation. -->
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
            {@render symbol(row.marks)}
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
</figure>
