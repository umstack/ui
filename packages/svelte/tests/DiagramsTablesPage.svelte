<script lang="ts">
  import type { serverPage } from '../../core/test-support/server-view-contract.js'
  import { OrgChart } from '../src/org-chart.js'
  import { FlowDiagram } from '../src/flow-diagram.js'
  import { ComparisonTable } from '../src/comparison-table.js'
  import { PivotTable } from '../src/pivot-table.js'
  import { CommentThread } from '../src/comment-thread.js'
  import { ActivityFeed } from '../src/activity-feed.js'
  import { SeatMap } from '../src/seat-map.js'

  let { page }: { page: typeof serverPage } = $props()
</script>

<main>
  <OrgChart {...page.orgChart} />
  <FlowDiagram {...page.flowDiagram} />
  <ComparisonTable {...page.comparisonTable} />
  <PivotTable {...page.pivotTable} />
  <CommentThread {...page.commentThread} />
  <ActivityFeed {...page.activityFeed} />
  <SeatMap {...page.seatMap} />
</main>
