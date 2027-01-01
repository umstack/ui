import '../../core/test-support/trusted-types.js'
import { act, StrictMode } from 'react'
import { createRoot, hydrateRoot, type Root } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { viewContract } from '../../core/test-support/view-contract.js'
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

const components = {
  ActivityFeed, AgendaList, CodeBlock, CommentThread, ComparisonTable, EventCalendar, ExpandableText, FlowDiagram, FormulaViewer,
  GanttChart, JsonViewer, LogViewer, MarkdownViewer, Menubar, OrgChart, PivotTable, ResourcePlanner, EditableText, RangeSlider, RichSelect, SeatMap, Timetable, VirtualTable,
}
const app = (name: keyof typeof components, props: object) => {
  const View = components[name] as (props: object) => React.JSX.Element
  return <StrictMode><View {...props} /></StrictMode>
}

const testGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
const runAct = async (fn: () => void | Promise<void>) => {
  testGlobal.IS_REACT_ACT_ENVIRONMENT = true
  try {
    await act(fn)
  } finally {
    delete testGlobal.IS_REACT_ACT_ENVIRONMENT
  }
}
const live = (root: Root, name: keyof typeof components, initial: object) => {
  let props = initial
  return {
    flush: () => runAct(async () => { await Promise.resolve() }),
    update: (next: object) => runAct(async () => { root.render(app(name, props = { ...props, ...next })) }),
    destroy: () => runAct(async () => { root.unmount() }),
  }
}

viewContract('React', {
  async mount(name, props) {
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)
    await runAct(async () => { root.render(app(name, props)) })
    return { container, ...live(root, name, props) }
  },
  render: (name, props) => renderToString(app(name, props)),
  async hydrate(container, name, props) {
    let root!: Root
    await runAct(async () => { root = hydrateRoot(container, app(name, props)) })
    return live(root, name, props)
  },
})
