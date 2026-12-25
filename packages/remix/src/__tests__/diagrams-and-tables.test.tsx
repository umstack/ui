import { createRoot } from '@remix-run/component'
import { renderToString } from '@remix-run/component/server'
import { orgChartContract } from '../../../core/test-support/org-chart-contract.js'
import { flowDiagramContract } from '../../../core/test-support/flow-diagram-contract.js'
import { comparisonTableContract } from '../../../core/test-support/comparison-table-contract.js'
import { pivotTableContract } from '../../../core/test-support/pivot-table-contract.js'
import { commentThreadContract } from '../../../core/test-support/comment-thread-contract.js'
import { activityFeedContract } from '../../../core/test-support/activity-feed-contract.js'
import { seatMapContract } from '../../../core/test-support/seat-map-contract.js'
import { serverPage, serverViewContract } from '../../../core/test-support/server-view-contract.js'
import { OrgChart } from '../org-chart.js'
import { FlowDiagram } from '../flow-diagram.js'
import { ComparisonTable } from '../comparison-table.js'
import { PivotTable } from '../pivot-table.js'
import { CommentThread } from '../comment-thread.js'
import { ActivityFeed } from '../activity-feed.js'
import { SeatMap } from '../seat-map.js'

function makeMount<P extends object>(render: (props: P) => ReturnType<typeof OrgChart> extends () => infer R ? R : never) {
  return async (initial: P) => {
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)
    let current = initial
    const draw = () => { root.render(render(current)); root.flush() }
    const flush = async () => { await Promise.resolve(); root.flush(); await Promise.resolve() }
    draw()
    return {
      container,
      flush,
      destroy: () => root.dispose(),
      async update(next: Partial<P>) {
        current = { ...current, ...next }
        draw()
        await flush()
      },
    }
  }
}

orgChartContract('Remix', makeMount(props => <OrgChart {...props} />))
flowDiagramContract('Remix', makeMount(props => <FlowDiagram {...props} />))
comparisonTableContract('Remix', makeMount(props => <ComparisonTable {...props} />))
pivotTableContract('Remix', makeMount(props => <PivotTable {...props} />))
commentThreadContract('Remix', makeMount(props => <CommentThread {...props} />))
activityFeedContract('Remix', makeMount(props => <ActivityFeed {...props} />))
seatMapContract('Remix', makeMount(props => <SeatMap {...props} />))

const page = () => (
  <main>
    <OrgChart {...serverPage.orgChart} />
    <FlowDiagram {...serverPage.flowDiagram} />
    <ComparisonTable {...serverPage.comparisonTable} />
    <PivotTable {...serverPage.pivotTable} />
    <CommentThread {...serverPage.commentThread} />
    <ActivityFeed {...serverPage.activityFeed} />
    <SeatMap {...serverPage.seatMap} />
  </main>
)
serverViewContract('Remix', {
  render: () => renderToString(page()),
  async hydrate(container) {
    const root = createRoot(container)
    root.render(page())
    root.flush()
    return { destroy: () => root.dispose() }
  },
})
