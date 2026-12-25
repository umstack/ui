import { act, StrictMode, type ReactElement } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import { orgChartContract, orgChartSample } from '../../core/test-support/org-chart-contract.js'
import { flowDiagramContract, flowDiagramSampleNodes, flowDiagramSampleEdges } from '../../core/test-support/flow-diagram-contract.js'
import { comparisonTableContract, comparisonColumnsSample, comparisonRowsSample } from '../../core/test-support/comparison-table-contract.js'
import { pivotTableContract, pivotSampleData } from '../../core/test-support/pivot-table-contract.js'
import { commentThreadContract, commentThreadSample } from '../../core/test-support/comment-thread-contract.js'
import { activityFeedContract, activityFeedSample } from '../../core/test-support/activity-feed-contract.js'
import { seatMapContract, seatMapSample } from '../../core/test-support/seat-map-contract.js'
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

afterEach(() => document.body.replaceChildren())

it('server-renders and hydrates all seven diagrams-and-tables components without mismatch', async () => {
  const tree = (
    <div>
      <OrgChart items={orgChartSample} label="Org" />
      <FlowDiagram nodes={flowDiagramSampleNodes} edges={flowDiagramSampleEdges} label="Flow" />
      <ComparisonTable columns={comparisonColumnsSample} rows={comparisonRowsSample} label="Plans" />
      <PivotTable data={pivotSampleData} rows={['faculty']} columns={['term']} valueField="enrolled" label="Pivot" />
      <CommentThread comments={commentThreadSample} label="Comments" />
      <ActivityFeed items={activityFeedSample} label="Activity" />
      <SeatMap items={seatMapSample} label="Seats" />
    </div>
  )
  const container = document.createElement('div')
  container.innerHTML = renderToString(tree)
  document.body.append(container)
  expect(container.querySelectorAll('section')).toHaveLength(7)

  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  let root!: ReturnType<typeof hydrateRoot>
  await runAct(async () => { root = hydrateRoot(container, tree) })
  expect(error).not.toHaveBeenCalled()
  expect(container.querySelector('[role="tree"]')).not.toBeNull()
  expect(container.querySelector('table.pivot-table-grid')).not.toBeNull()
  expect(container.querySelector('.seat-map-item')).not.toBeNull()
  error.mockRestore()
  await runAct(async () => { root.unmount() })
})
