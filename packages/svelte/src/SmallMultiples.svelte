<script lang="ts">
  import { cls, smallMultiplesView } from '@umstack/core'
  import type { ChartMark } from '@umstack/core'
  import ChartFrame from './ChartFrame.svelte'
  import type { SmallMultiplesProps } from './chart.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/chart'

  let {
    label, description, hideLabel, locale, formatValue, labels, i18n: propsI18n,
    type, categories, panels, layout, stacked, zeroBaseline, height, minPanelWidth, min, max, targets, ranges,
    class: className,
    ...rest
  }: SmallMultiplesProps = $props()
  const contextI18n = useI18n()
  const resolvedI18n = $derived(propsI18n ?? contextI18n.current)
  const id = $props.id()
  const view = $derived(smallMultiplesView({
    label, description, hideLabel, locale: locale ?? resolvedI18n.locale, i18n: resolvedI18n, formatValue, labels,
    type, categories, panels, layout, stacked, zeroBaseline, height, minPanelWidth, min, max, targets, ranges,
  }, id))
</script>

{#snippet symbol(marks: ChartMark[])}
  <svg class="chart-key" viewBox="0 0 16 16" aria-hidden="true">
    {#each marks as mark (mark.key)}
      <path class="chart-mark" data-kind={mark.kind} data-color={mark.color} data-level={mark.level} d={mark.d} fill={mark.fill} />
    {/each}
  </svg>
{/snippet}

<section
  {...rest}
  class={cls('chart-multiples', className as string | undefined)}
  aria-labelledby={view.titleId}
  aria-describedby={view.description ? view.descriptionId : undefined}
>
  <div class="chart-caption" data-hidden={view.hideLabel ? '' : undefined}>
    <span class="chart-title" id={view.titleId}>{view.label}</span>
    {#if view.description}<span class="chart-description" id={view.descriptionId}>{view.description}</span>{/if}
  </div>
  {#if view.patterns.length}
    <svg class="chart-defs" aria-hidden="true">
      <defs>
        {#each view.patterns as pattern (pattern.id)}
          <pattern id={pattern.id} width={pattern.size} height={pattern.size} patternUnits="userSpaceOnUse">
            <path class="chart-texture" d={pattern.d} />
          </pattern>
        {/each}
      </defs>
    </svg>
  {/if}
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
  {#if view.empty}
    <p class="chart-multiples-empty">{view.empty}</p>
  {:else}
    <div class="chart-multiples-grid" style={`--chart-panel-min: ${view.minPanelWidth}px`}>
      {#each view.panels as panel (panel.key)}
        <ChartFrame create={panel.create} />
      {/each}
    </div>
  {/if}
</section>
