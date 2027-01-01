<script lang="ts">
  import type { ChartShapeTestProps } from '../../core/test-support/chart-shapes-contract.js'
  import { Histogram } from '../src/histogram.js'
  import { ScatterChart } from '../src/scatter-chart.js'
  import { Gauge } from '../src/gauge.js'
  import { FunnelChart } from '../src/funnel-chart.js'
  import { Treemap } from '../src/treemap.js'
  import { RadarChart } from '../src/radar-chart.js'
  import { SankeyChart } from '../src/sankey-chart.js'
  import { CandlestickChart } from '../src/candlestick-chart.js'
  import { SunburstChart } from '../src/sunburst-chart.js'
  import { LiveChart } from '../src/live-chart.js'
  import { InteractiveChart } from '../src/interactive-chart.js'
  import { I18nProvider } from '../src/i18n.js'

  let { initial }: { initial: ChartShapeTestProps } = $props()
  // svelte-ignore state_referenced_locally
  let current = $state<ChartShapeTestProps>(initial)
  export function update(next: ChartShapeTestProps) { current = next }
</script>

{#snippet example({ language, ...chart }: ChartShapeTestProps)}
  {#if chart.kind === 'histogram'}
    <Histogram {...chart} />
  {:else if chart.kind === 'scatter-chart'}
    <ScatterChart {...chart} />
  {:else if chart.kind === 'gauge'}
    <Gauge {...chart} />
  {:else if chart.kind === 'funnel-chart'}
    <FunnelChart {...chart} />
  {:else if chart.kind === 'treemap'}
    <Treemap {...chart} />
  {:else if chart.kind === 'radar-chart'}
    <RadarChart {...chart} />
  {:else if chart.kind === 'sankey-chart'}
    <SankeyChart {...chart} />
  {:else if chart.kind === 'candlestick-chart'}
    <CandlestickChart {...chart} />
  {:else if chart.kind === 'sunburst-chart'}
    <SunburstChart {...chart} />
  {:else if chart.kind === 'interactive-chart'}
    <InteractiveChart {...chart} />
  {:else}
    <LiveChart {...chart} />
  {/if}
{/snippet}

{#if current.language}
  <I18nProvider {...current.language}>{@render example(current)}</I18nProvider>
{:else}
  {@render example(current)}
{/if}
