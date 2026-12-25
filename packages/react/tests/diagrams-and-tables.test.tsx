import { act, StrictMode, type ReactElement } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { orgChartContract } from '../../core/test-support/org-chart-contract.js'
import { flowDiagramContract } from '../../core/test-support/flow-diagram-contract.js'
import { comparisonTableContract } from '../../core/test-support/comparison-table-contract.js'
import { pivotTableContract } from '../../core/test-support/pivot-table-contract.js'
import { commentThreadContract } from '../../core/test-support/comment-thread-contract.js'
import { activityFeedContract } from '../../core/test-support/activity-feed-contract.js'
import { seatMapContract } from '../../core/test-support/seat-map-contract.js'
import { serverPage, serverViewContract } from '../../core/test-support/server-view-contract.js'
import { OrgChart } from '../src/org-chart.js'
import { FlowDiagram } from '../src/flow-diagram.js'
import { ComparisonTable } from '../src/comparison-table.js'
import { PivotTable } from '../src/pivot-table.js'
import { CommentThread } from '../src/comment-thread.js'
import { ActivityFeed } from '../src/activity-feed.js'
import { SeatMap } from '../src/seat-map.js'

const testGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
const runAct = async (fn: () => void | Promise<void>) => {
  testGlobal.IS_REACT_ACT_ENVIRONMENT = true
  try { await act(fn) } finally { delete testGlobal.IS_REACT_ACT_ENVIRONMENT }
}

function makeMount<P extends object>(render: (props: P) => ReactElement) {
  return async (initial: P) => {
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)
    let current = initial
    const draw = () => runAct(async () => { root.render(<StrictMode>{render(current)}</StrictMode>) })
    await draw()
    return {
      container,
      flush: () => runAct(async () => { await Promise.resolve() }),
      update: async (next: Partial<P>) => { current = { ...current, ...next }; await draw() },
      destroy: () => runAct(async () => { root.unmount() }),
    }
  }
}

orgChartContract('React', makeMount(props => <OrgChart {...props} />))
flowDiagramContract('React', makeMount(props => <FlowDiagram {...props} />))
comparisonTableContract('React', makeMount(props => <ComparisonTable {...props} />))
pivotTableContract('React', makeMount(props => <PivotTable {...props} />))
commentThreadContract('React', makeMount(props => <CommentThread {...props} />))
activityFeedContract('React', makeMount(props => <ActivityFeed {...props} />))
seatMapContract('React', makeMount(props => <SeatMap {...props} />))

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
serverViewContract('React', {
  render: () => renderToString(page()),
  async hydrate(container) {
    let root!: ReturnType<typeof hydrateRoot>
    await runAct(async () => { root = hydrateRoot(container, page()) })
    return { destroy: () => runAct(async () => { root.unmount() }) }
  },
})
