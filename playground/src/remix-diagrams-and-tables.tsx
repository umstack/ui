import { createRoot } from '@remix-run/component'
import { OrgChart } from '@umstack/remix/org-chart'
import { FlowDiagram } from '@umstack/remix/flow-diagram'
import { ComparisonTable } from '@umstack/remix/comparison-table'
import { PivotTable } from '@umstack/remix/pivot-table'
import { CommentThread } from '@umstack/remix/comment-thread'
import { ActivityFeed } from '@umstack/remix/activity-feed'
import { SeatMap } from '@umstack/remix/seat-map'
import {
  activityFeedData,
  commentThreadData,
  comparisonTableData,
  flowDiagramData,
  orgChartData,
  pivotTableData,
  seatMapData,
} from './diagrams-and-tables-data'
import { getLocale } from './i18n'

export type DiagramsTablesSlug =
  | 'org-chart' | 'flow-diagram' | 'comparison-table' | 'pivot-table'
  | 'comment-thread' | 'activity-feed' | 'seat-map'

export function mountRemixDiagramOrTable(container: HTMLElement, slug: DiagramsTablesSlug): () => void {
  const loc = getLocale()
  const root = createRoot(container)
  switch (slug) {
    case 'org-chart': {
      const d = orgChartData[loc]
      root.render(<OrgChart label={d.label} items={d.items} searchable />)
      break
    }
    case 'flow-diagram': {
      const d = flowDiagramData[loc]
      root.render(<FlowDiagram label={d.label} nodes={d.nodes} edges={d.edges} defaultSelectedNodeId="legal" />)
      break
    }
    case 'comparison-table': {
      const d = comparisonTableData[loc]
      root.render(<ComparisonTable label={d.label} columns={d.columns} rows={d.rows} collapsibleGroups />)
      break
    }
    case 'pivot-table': {
      const d = pivotTableData[loc]
      root.render(<PivotTable label={d.label} data={d.data} rows={d.rows} columns={d.columns} valueField={d.valueField} />)
      break
    }
    case 'comment-thread': {
      const d = commentThreadData[loc]
      root.render(<CommentThread label={d.label} comments={d.comments} />)
      break
    }
    case 'activity-feed': {
      const d = activityFeedData[loc]
      root.render(<ActivityFeed label={d.label} items={d.items} filterable typeLabels={d.typeLabels} />)
      break
    }
    case 'seat-map': {
      const d = seatMapData[loc]
      root.render(<SeatMap label={d.label} stageLabel={d.stageLabel} items={d.items} defaultSelectedIds={['a1']} />)
      break
    }
  }
  root.flush()
  return () => root.dispose()
}
