import { flushSync, mount, tick, unmount } from 'svelte'
import { orgChartContract } from '../../core/test-support/org-chart-contract.js'
import { flowDiagramContract } from '../../core/test-support/flow-diagram-contract.js'
import { comparisonTableContract } from '../../core/test-support/comparison-table-contract.js'
import { pivotTableContract } from '../../core/test-support/pivot-table-contract.js'
import { commentThreadContract } from '../../core/test-support/comment-thread-contract.js'
import { activityFeedContract } from '../../core/test-support/activity-feed-contract.js'
import { seatMapContract } from '../../core/test-support/seat-map-contract.js'
import Harness from './DiagramsTablesHarness.svelte'

function makeMount<P extends object>(kind: 'org-chart' | 'flow-diagram' | 'comparison-table' | 'pivot-table' | 'comment-thread' | 'activity-feed' | 'seat-map') {
  return async (initial: P) => {
    const container = document.createElement('div')
    document.body.append(container)
    const app = mount(Harness, { target: container, props: { kind, initial } })
    const flush = async () => { flushSync(); await tick(); flushSync() }
    await flush()
    return {
      container,
      flush,
      destroy: () => unmount(app),
      async update(next: Partial<P>) { app.update(next as Record<string, unknown>); await flush() },
    }
  }
}

orgChartContract('Svelte', makeMount('org-chart'))
flowDiagramContract('Svelte', makeMount('flow-diagram'))
comparisonTableContract('Svelte', makeMount('comparison-table'))
pivotTableContract('Svelte', makeMount('pivot-table'))
commentThreadContract('Svelte', makeMount('comment-thread'))
activityFeedContract('Svelte', makeMount('activity-feed'))
seatMapContract('Svelte', makeMount('seat-map'))
