import '../../../core/test-support/trusted-types.js'
import { createRoot } from '@remix-run/component'
import type { Handle } from '@remix-run/component'
import { renderToString } from '@remix-run/component/server'
import { viewContract, type ViewComponentName } from '../../../core/test-support/view-contract.js'
import { ActivityFeed } from '../activity-feed.js'
import { AgendaList } from '../agenda-list.js'
import { CodeBlock } from '../code-block.js'
import { CommentThread } from '../comment-thread.js'
import { ComparisonTable } from '../comparison-table.js'
import { EventCalendar } from '../event-calendar.js'
import { ExpandableText } from '../expandable-text.js'
import { FlowDiagram } from '../flow-diagram.js'
import { FormulaViewer } from '../formula-viewer.js'
import { GanttChart } from '../gantt-chart.js'
import { JsonViewer } from '../json-viewer.js'
import { LogViewer } from '../log-viewer.js'
import { MarkdownViewer } from '../markdown-viewer.js'
import { OrgChart } from '../org-chart.js'
import { PivotTable } from '../pivot-table.js'
import { ResourcePlanner } from '../resource-planner.js'
import { Menubar } from '../menubar.js'
import { RangeSlider } from '../range-slider.js'
import { EditableText } from '../editable-text.js'
import { RichSelect } from '../rich-select.js'
import { SeatMap } from '../seat-map.js'
import { Timetable } from '../timetable.js'
import { VirtualTable } from '../virtual-table.js'

const components = {
  ActivityFeed, AgendaList, CodeBlock, CommentThread, ComparisonTable, EventCalendar, ExpandableText, FlowDiagram, FormulaViewer,
  GanttChart, JsonViewer, LogViewer, MarkdownViewer, Menubar, OrgChart, PivotTable, ResourcePlanner, EditableText, RangeSlider, RichSelect, SeatMap, Timetable, VirtualTable,
}
const element = (name: ViewComponentName, props: object) => {
  const View = components[name] as (handle: Handle<object>) => () => JSX.Element
  return <View {...props} />
}
async function start(container: HTMLElement, name: ViewComponentName, initial: object) {
  const root = createRoot(container)
  let props = initial
  const flush = async () => { await Promise.resolve(); root.flush(); await Promise.resolve() }
  const draw = async () => { root.render(element(name, props)); root.flush(); await flush() }
  await draw()
  return {
    flush,
    update: async (next: object) => { props = { ...props, ...next }; await draw() },
    destroy: () => root.dispose(),
  }
}

viewContract('Remix', {
  async mount(name, props) {
    const container = document.createElement('div')
    document.body.append(container)
    return { container, ...await start(container, name, props) }
  },
  render: (name, props) => renderToString(element(name, props)),
  hydrate: start,
})
