import '../../core/test-support/trusted-types.js'
import { createApp, createSSRApp, h, nextTick, shallowReactive, type App, type Component } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { viewContract, type ViewComponentName } from '../../core/test-support/view-contract.js'
import { ActivityFeed } from '../src/activity-feed.js'
import { AgendaList } from '../src/agenda-list.js'
import { CodeBlock } from '../src/code-block.js'
import { CommentThread } from '../src/comment-thread.js'
import { ComparisonTable } from '../src/comparison-table.js'
import { EventCalendar } from '../src/event-calendar.js'
import { ExpandableText } from '../src/expandable-text.js'
import { FlowDiagram } from '../src/flow-diagram.js'
import { FormulaViewer } from '../src/formula-viewer.js'
import { GanttChart } from '../src/gantt-chart.js'
import { JsonViewer } from '../src/json-viewer.js'
import { LogViewer } from '../src/log-viewer.js'
import { MarkdownViewer } from '../src/markdown-viewer.js'
import { OrgChart } from '../src/org-chart.js'
import { PivotTable } from '../src/pivot-table.js'
import { ResourcePlanner } from '../src/resource-planner.js'
import { Menubar } from '../src/menubar.js'
import { RangeSlider } from '../src/range-slider.js'
import { EditableText } from '../src/editable-text.js'
import { RichSelect } from '../src/rich-select.js'
import { SeatMap } from '../src/seat-map.js'
import { Timetable } from '../src/timetable.js'
import { VirtualTable } from '../src/virtual-table.js'

const components: Record<ViewComponentName, Component> = {
  ActivityFeed, AgendaList, CodeBlock, CommentThread, ComparisonTable, EventCalendar, ExpandableText, FlowDiagram, FormulaViewer,
  GanttChart, JsonViewer, LogViewer, MarkdownViewer, Menubar, OrgChart, PivotTable, ResourcePlanner, EditableText, RangeSlider, RichSelect, SeatMap, Timetable, VirtualTable,
}
const flush = async () => { await nextTick(); await nextTick() }
async function start(create: typeof createApp, container: HTMLElement, name: ViewComponentName, props: object) {
  const state = shallowReactive({ ...props })
  const app: App = create({ render: () => h(components[name], { ...state }) })
  app.mount(container)
  await flush()
  return {
    flush,
    update: async (next: object) => { Object.assign(state, next); await flush() },
    destroy: () => app.unmount(),
  }
}

viewContract('Vue', {
  async mount(name, props) {
    const container = document.createElement('div')
    document.body.append(container)
    return { container, ...await start(createApp, container, name, props) }
  },
  render: (name, props) => renderToString(createSSRApp({ render: () => h(components[name], props) })),
  hydrate: (container, name, props) => start(createSSRApp, container, name, props),
})
