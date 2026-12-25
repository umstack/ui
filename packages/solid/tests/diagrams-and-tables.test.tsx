import { createSignal, flush as flushSolid } from 'solid-js'
import { render, type JSX } from '@solidjs/web'
import { orgChartContract } from '../../core/test-support/org-chart-contract.js'
import { flowDiagramContract } from '../../core/test-support/flow-diagram-contract.js'
import { comparisonTableContract } from '../../core/test-support/comparison-table-contract.js'
import { pivotTableContract } from '../../core/test-support/pivot-table-contract.js'
import { commentThreadContract } from '../../core/test-support/comment-thread-contract.js'
import { activityFeedContract } from '../../core/test-support/activity-feed-contract.js'
import { seatMapContract } from '../../core/test-support/seat-map-contract.js'
import { OrgChart } from '../src/org-chart.js'
import { FlowDiagram } from '../src/flow-diagram.js'
import { ComparisonTable } from '../src/comparison-table.js'
import { PivotTable } from '../src/pivot-table.js'
import { CommentThread } from '../src/comment-thread.js'
import { ActivityFeed } from '../src/activity-feed.js'
import { SeatMap } from '../src/seat-map.js'

function makeMount<P extends object>(view: (getProps: () => P) => JSX.Element) {
  return async (initial: P) => {
    const container = document.createElement('div')
    document.body.append(container)
    const [props, setProps] = createSignal<{ value: P }>({ value: initial })
    const destroy = render(() => view(() => props().value), container)
    const flush = async () => { flushSolid(); await Promise.resolve(); await Promise.resolve() }
    await flush()
    return {
      container,
      flush,
      destroy,
      async update(next: Partial<P>) { setProps(prev => ({ value: { ...prev.value, ...next } })); await flush() },
    }
  }
}

orgChartContract('Solid', makeMount(getProps => <OrgChart {...getProps()} />))
flowDiagramContract('Solid', makeMount(getProps => <FlowDiagram {...getProps()} />))
comparisonTableContract('Solid', makeMount(getProps => <ComparisonTable {...getProps()} />))
pivotTableContract('Solid', makeMount(getProps => <PivotTable {...getProps()} />))
commentThreadContract('Solid', makeMount(getProps => <CommentThread {...getProps()} />))
activityFeedContract('Solid', makeMount(getProps => <ActivityFeed {...getProps()} />))
seatMapContract('Solid', makeMount(getProps => <SeatMap {...getProps()} />))
