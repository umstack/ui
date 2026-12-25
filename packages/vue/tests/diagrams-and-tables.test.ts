import { createApp, createSSRApp, h, nextTick, shallowReactive, type Component } from 'vue'
import { renderToString } from 'vue/server-renderer'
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

function makeMount<P extends object>(component: Component) {
  return async (initial: P) => {
    const container = document.createElement('div')
    document.body.append(container)
    const state = shallowReactive({ ...initial })
    const app = createApp({ render: () => h(component, { ...state }) })
    app.mount(container)
    const flush = async () => { await nextTick(); await nextTick() }
    await flush()
    return {
      container,
      flush,
      destroy: () => app.unmount(),
      async update(next: Partial<P>) { Object.assign(state, next); await flush() },
    }
  }
}

orgChartContract('Vue', makeMount(OrgChart))
flowDiagramContract('Vue', makeMount(FlowDiagram))
comparisonTableContract('Vue', makeMount(ComparisonTable))
pivotTableContract('Vue', makeMount(PivotTable))
commentThreadContract('Vue', makeMount(CommentThread))
activityFeedContract('Vue', makeMount(ActivityFeed))
seatMapContract('Vue', makeMount(SeatMap))

const page = () => createSSRApp({ render: () => h('main', [
  h(OrgChart, serverPage.orgChart),
  h(FlowDiagram, serverPage.flowDiagram),
  h(ComparisonTable, serverPage.comparisonTable),
  h(PivotTable, serverPage.pivotTable),
  h(CommentThread, serverPage.commentThread),
  h(ActivityFeed, serverPage.activityFeed),
  h(SeatMap, serverPage.seatMap),
]) })
serverViewContract('Vue', {
  render: () => renderToString(page()),
  async hydrate(container) {
    const app = page()
    app.mount(container)
    await nextTick()
    return { destroy: () => app.unmount() }
  },
})
