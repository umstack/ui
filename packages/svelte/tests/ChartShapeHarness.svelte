<script lang="ts">
  import type { ChartShapeTestProps } from '../../core/test-support/chart-shapes-contract.js'
  import { Histogram } from '../src/histogram.js'
  import { ScatterChart } from '../src/scatter-chart.js'
  import { Gauge } from '../src/gauge.js'
  import { FunnelChart } from '../src/funnel-chart.js'
  import { Treemap } from '../src/treemap.js'
  import { LiveChart } from '../src/live-chart.js'
  import { InteractiveChart } from '../src/interactive-chart.js'

  let { initial }: { initial: ChartShapeTestProps } = $props()
  // svelte-ignore state_referenced_locally
  let current = $state<ChartShapeTestProps>(initial)
  export function update(next: ChartShapeTestProps) { current = next }
</script>

{#if current.kind === 'histogram'}
  <Histogram {...current} />
{:else if current.kind === 'scatter-chart'}
  <ScatterChart {...current} />
{:else if current.kind === 'gauge'}
  <Gauge {...current} />
{:else if current.kind === 'funnel-chart'}
  <FunnelChart {...current} />
{:else if current.kind === 'treemap'}
  <Treemap {...current} />
{:else if current.kind === 'interactive-chart'}
  <InteractiveChart {...current} />
{:else}
  <LiveChart {...current} />
{/if}
