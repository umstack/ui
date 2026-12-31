<script lang="ts">
  import { cls, sparklineView } from '@umstack/core'
  import ChartTable from './ChartTable.svelte'
  import type { SparklineProps } from './chart.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/chart'

  let {
    label, values, categories, variant, color, min, max, dataTable, locale, formatValue, labels, i18n: propsI18n,
    class: className,
    ...rest
  }: SparklineProps = $props()
  const contextI18n = useI18n()
  const resolvedI18n = $derived(propsI18n ?? contextI18n.current)
  const view = $derived(sparklineView({
    label, values, categories, variant, color, min, max, dataTable, locale: locale ?? resolvedI18n.locale, i18n: resolvedI18n, formatValue, labels,
  }))
</script>

<div {...rest} class={cls('sparkline', className as string | undefined)}>
  <svg class="sparkline-image" role="img" aria-label={view.imageLabel} viewBox={view.viewBox} preserveAspectRatio="none">
    {#each view.marks as mark (mark.key)}
      <path class="chart-mark" data-kind={mark.kind} data-color={mark.color} d={mark.d} />
    {/each}
  </svg>
  {#if view.empty}<span class="sparkline-empty" aria-hidden="true">{view.empty}</span>{/if}
  {#if view.table}<ChartTable label={view.tableLabel} table={view.table} />{/if}
</div>
