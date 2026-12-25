<script lang="ts">
  import { untrack } from 'svelte'
  import type {
    ActivityFeedOptions,
    CommentThreadOptions,
    ComparisonTableOptions,
    FlowDiagramOptions,
    OrgChartOptions,
    PivotTableOptions,
    SeatMapOptions,
  } from '@umstack/core'
  import { OrgChart } from '../src/org-chart.js'
  import { FlowDiagram } from '../src/flow-diagram.js'
  import { ComparisonTable } from '../src/comparison-table.js'
  import { PivotTable } from '../src/pivot-table.js'
  import { CommentThread } from '../src/comment-thread.js'
  import { ActivityFeed } from '../src/activity-feed.js'
  import { SeatMap } from '../src/seat-map.js'

  type Kind = 'org-chart' | 'flow-diagram' | 'comparison-table' | 'pivot-table' | 'comment-thread' | 'activity-feed' | 'seat-map'
  let { kind, initial }: { kind: Kind; initial: unknown } = $props()
  let current: unknown = $state.raw(untrack(() => initial))
  export function update(next: Record<string, unknown>) {
    current = { ...(current as Record<string, unknown>), ...next }
  }
</script>

{#if kind === 'org-chart'}
  <OrgChart {...(current as OrgChartOptions)} />
{:else if kind === 'flow-diagram'}
  <FlowDiagram {...(current as FlowDiagramOptions)} />
{:else if kind === 'comparison-table'}
  <ComparisonTable {...(current as ComparisonTableOptions)} />
{:else if kind === 'pivot-table'}
  <PivotTable {...(current as PivotTableOptions)} />
{:else if kind === 'comment-thread'}
  <CommentThread {...(current as CommentThreadOptions)} />
{:else if kind === 'activity-feed'}
  <ActivityFeed {...(current as ActivityFeedOptions)} />
{:else if kind === 'seat-map'}
  <SeatMap {...(current as SeatMapOptions)} />
{/if}
