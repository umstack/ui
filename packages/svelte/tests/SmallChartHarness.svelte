<script lang="ts">
  import type { Component } from 'svelte'
  import type { SmallChartTestProps } from '../../core/test-support/small-chart-contract.js'
  import { CalendarHeatmap, Heatmap, Sparkline } from '../src/chart.js'

  let { initial }: { initial: SmallChartTestProps } = $props()
  // svelte-ignore state_referenced_locally
  let current = $state.raw(initial)
  export function update(next: SmallChartTestProps) { current = next }
  const components = { sparkline: Sparkline, heatmap: Heatmap, 'calendar-heatmap': CalendarHeatmap }
  const Chart = $derived(components[current.kind] as unknown as Component<Record<string, unknown>>)
  const options = $derived.by(() => { const { kind, ...rest } = current; return rest as Record<string, unknown> })
</script>

<Chart {...options} />
