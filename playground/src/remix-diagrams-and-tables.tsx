import { createRoot } from '@remix-run/component'
import type { Handle } from '@remix-run/component'
import { OrgChart } from '@umstack/remix/org-chart'
import { FlowDiagram } from '@umstack/remix/flow-diagram'
import { ComparisonTable } from '@umstack/remix/comparison-table'
import { PivotTable } from '@umstack/remix/pivot-table'
import { CommentThread } from '@umstack/remix/comment-thread'
import { ActivityFeed } from '@umstack/remix/activity-feed'
import { SeatMap } from '@umstack/remix/seat-map'
import {
  activityFeedData,
  addComment,
  commentThreadData,
  comparisonTableData,
  flowDiagramData,
  orgChartData,
  pivotTableData,
  removeComment,
  seatMapData,
} from './diagrams-and-tables-data'
import { getContentLocale } from './i18n'

export type DiagramsTablesSlug =
  | 'org-chart' | 'flow-diagram' | 'comparison-table' | 'pivot-table'
  | 'comment-thread' | 'activity-feed' | 'seat-map'

function CommentExample(handle: Handle) {
  const locale = getContentLocale()
  const { label, labels, comments: initial } = commentThreadData[locale]
  let comments = initial
  return () => (
    <CommentThread
      label={label}
      labels={labels}
      comments={comments}
      onReply={({ parentId, body }) => { comments = addComment(comments, parentId, body, locale); void handle.update() }}
      onDelete={id => { comments = removeComment(comments, id); void handle.update() }}
    />
  )
}

export function mountRemixDiagramOrTable(container: HTMLElement, slug: DiagramsTablesSlug): () => void {
  const loc = getContentLocale()
  const root = createRoot(container)
  switch (slug) {
    case 'org-chart': {
      const d = orgChartData[loc]
      root.render(<OrgChart label={d.label} labels={d.labels} items={d.items} searchable />)
      break
    }
    case 'flow-diagram': {
      const d = flowDiagramData[loc]
      root.render(<FlowDiagram label={d.label} labels={d.labels} nodes={d.nodes} edges={d.edges} defaultSelectedNodeId="legal" />)
      break
    }
    case 'comparison-table': {
      const d = comparisonTableData[loc]
      root.render(<ComparisonTable label={d.label} labels={d.labels} columns={d.columns} rows={d.rows} collapsibleGroups />)
      break
    }
    case 'pivot-table': {
      const d = pivotTableData[loc]
      root.render(<PivotTable label={d.label} labels={d.labels} data={d.data} rows={d.rows} columns={d.columns} valueField={d.valueField} locale={d.locale} />)
      break
    }
    case 'comment-thread': {
      root.render(<CommentExample />)
      break
    }
    case 'activity-feed': {
      const d = activityFeedData[loc]
      root.render(<ActivityFeed label={d.label} labels={d.labels} items={d.items} filterable typeLabels={d.typeLabels} />)
      break
    }
    case 'seat-map': {
      const d = seatMapData[loc]
      root.render(<SeatMap label={d.label} labels={d.labels} stageLabel={d.stageLabel} items={d.items} defaultSelectedIds={['a1']} />)
      break
    }
  }
  root.flush()
  return () => root.dispose()
}
