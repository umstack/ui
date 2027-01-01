import '../../core/test-support/trusted-types.js'
import '@angular/compiler'
import { createComponent, PLATFORM_ID, provideZonelessChangeDetection, type Type } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { vi } from 'vitest'
import { viewContract, type ViewComponentName } from '../../core/test-support/view-contract.js'
import { UmActivityFeed } from '../dist/activity-feed.js'
import { UmAgendaList } from '../dist/agenda-list.js'
import { UmCodeBlock } from '../dist/code-block.js'
import { UmCommentThread } from '../dist/comment-thread.js'
import { UmComparisonTable } from '../dist/comparison-table.js'
import { UmEventCalendar } from '../dist/event-calendar.js'
import { UmExpandableText } from '../dist/expandable-text.js'
import { UmFlowDiagram } from '../dist/flow-diagram.js'
import { UmFormulaViewer } from '../dist/formula-viewer.js'
import { UmGanttChart } from '../dist/gantt-chart.js'
import { UmJsonViewer } from '../dist/json-viewer.js'
import { UmLogViewer } from '../dist/log-viewer.js'
import { UmMarkdownViewer } from '../dist/markdown-viewer.js'
import { UmOrgChart } from '../dist/org-chart.js'
import { UmPivotTable } from '../dist/pivot-table.js'
import { UmResourcePlanner } from '../dist/resource-planner.js'
import { UmMenubar } from '../dist/menubar.js'
import { UmRangeSlider } from '../dist/range-slider.js'
import { UmEditableText } from '../dist/editable-text.js'
import { UmRichSelect } from '../dist/rich-select.js'
import { UmSeatMap } from '../dist/seat-map.js'
import { UmTimetable } from '../dist/timetable.js'
import { UmVirtualTable } from '../dist/virtual-table.js'

const components: Record<ViewComponentName, Type<unknown>> = {
  ActivityFeed: UmActivityFeed,
  AgendaList: UmAgendaList,
  CodeBlock: UmCodeBlock,
  CommentThread: UmCommentThread,
  ComparisonTable: UmComparisonTable,
  EventCalendar: UmEventCalendar,
  ExpandableText: UmExpandableText,
  FlowDiagram: UmFlowDiagram,
  FormulaViewer: UmFormulaViewer,
  GanttChart: UmGanttChart,
  JsonViewer: UmJsonViewer,
  LogViewer: UmLogViewer,
  MarkdownViewer: UmMarkdownViewer,
  OrgChart: UmOrgChart,
  PivotTable: UmPivotTable,
  ResourcePlanner: UmResourcePlanner,
  Menubar: UmMenubar,
  RangeSlider: UmRangeSlider,
  EditableText: UmEditableText,
  RichSelect: UmRichSelect,
  SeatMap: UmSeatMap,
  Timetable: UmTimetable,
  VirtualTable: UmVirtualTable,
}

async function start(name: ViewComponentName, props: object, platform = 'browser') {
  const app = await createApplication({ providers: [provideZonelessChangeDetection(), { provide: PLATFORM_ID, useValue: platform }] })
  // Angular creates an application in this mode only with the platform of its server package.
  if (platform === 'server') vi.stubGlobal('ngServerMode', true)
  const container = document.createElement('div')
  document.body.append(container)
  const ref = createComponent(components[name], { environmentInjector: app.injector, hostElement: container })
  const set = (next: object) => { for (const [input, value] of Object.entries(next)) ref.setInput(input, value) }
  set(props)
  app.attachView(ref.hostView)
  const flush = async () => { app.tick(); await Promise.resolve(); app.tick() }
  await flush()
  return {
    container,
    flush,
    update: async (next: object) => { set(next); await flush() },
    destroy: () => { ref.destroy(); app.destroy() },
  }
}

viewContract('Angular', {
  mount: start,
  // What @angular/platform-server does, which this workspace does not install.
  serverHasDocument: true,
  async render(name, props) {
    const { container, destroy } = await start(name, props, 'server')
    const html = container.innerHTML
    destroy()
    vi.unstubAllGlobals()
    return html
  },
})
