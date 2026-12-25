<script lang="ts">
  import type { ChartTestProps } from '../../core/test-support/chart-contract.js'
  import { BarChart, DonutChart, LineChart } from '../src/chart.js'

  let { initial }: { initial: ChartTestProps } = $props()
  // svelte-ignore state_referenced_locally
  let current = $state.raw(initial)
  export function update(next: ChartTestProps) { current = next }
  const options = $derived.by(() => { const { kind, ...rest } = current; return rest as object })
</script>

{#if current.kind === 'line'}
  <LineChart {...options as Omit<Extract<ChartTestProps, { kind: 'line' }>, 'kind'>} />
{:else if current.kind === 'bar'}
  <BarChart {...options as Omit<Extract<ChartTestProps, { kind: 'bar' }>, 'kind'>} />
{:else}
  <DonutChart {...options as Omit<Extract<ChartTestProps, { kind: 'donut' }>, 'kind'>} />
{/if}
