<script lang="ts">
  import type { ChartBarsTestProps } from '../../core/test-support/chart-bars-contract.js'
  import { AreaChart, BarChart, ComboChart, LineChart, SmallMultiples } from '../src/chart.js'

  let { initial }: { initial: ChartBarsTestProps } = $props()
  // svelte-ignore state_referenced_locally
  let current = $state.raw(initial)
  export function update(next: ChartBarsTestProps) { current = next }
  const options = $derived.by(() => { const { kind, ...rest } = current; return rest as object })
</script>

{#if current.kind === 'bar'}
  <BarChart {...options as Omit<Extract<ChartBarsTestProps, { kind: 'bar' }>, 'kind'>} />
{:else if current.kind === 'area'}
  <AreaChart {...options as Omit<Extract<ChartBarsTestProps, { kind: 'area' }>, 'kind'>} />
{:else if current.kind === 'combo'}
  <ComboChart {...options as Omit<Extract<ChartBarsTestProps, { kind: 'combo' }>, 'kind'>} />
{:else if current.kind === 'multiples'}
  <SmallMultiples {...options as Omit<Extract<ChartBarsTestProps, { kind: 'multiples' }>, 'kind'>} />
{:else}
  <LineChart {...options as Omit<Extract<ChartBarsTestProps, { kind: 'line' }>, 'kind'>} />
{/if}
