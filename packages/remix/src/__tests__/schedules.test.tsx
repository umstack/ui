import { createRoot } from '@remix-run/component'
import type { Handle } from '@remix-run/component'
import { renderToString } from '@remix-run/component/server'
import { vi } from 'vitest'
import { agendaListContract } from '../../../core/test-support/agenda-list-contract.js'
import { eventCalendarContract } from '../../../core/test-support/event-calendar-contract.js'
import { ganttChartContract } from '../../../core/test-support/gantt-chart-contract.js'
import { resourcePlannerContract } from '../../../core/test-support/resource-planner-contract.js'
import { scheduleServerContract } from '../../../core/test-support/schedule-server-contract.js'
import { timetableContract } from '../../../core/test-support/timetable-contract.js'
import { AgendaList } from '../agenda-list.js'
import { EventCalendar } from '../event-calendar.js'
import { GanttChart } from '../gantt-chart.js'
import { ResourcePlanner } from '../resource-planner.js'
import { Timetable } from '../timetable.js'

function makeHarness<P extends object>(renderEl: (props: P) => JSX.Element) {
  return async (initial: P) => {
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)
    let current = initial
    const draw = () => {
      root.render(renderEl(current))
      root.flush()
    }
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

eventCalendarContract('Remix', makeHarness(props => <EventCalendar {...props} />))
timetableContract('Remix', makeHarness(props => <Timetable {...props} />))
agendaListContract('Remix', makeHarness(props => <AgendaList {...props} />))
ganttChartContract('Remix', makeHarness(props => <GanttChart {...props} />))
resourcePlannerContract('Remix', makeHarness(props => <ResourcePlanner {...props} />))

const components = { AgendaList, EventCalendar, GanttChart, ResourcePlanner, Timetable }
scheduleServerContract(
  'Remix',
  async (name, props) => {
    const Schedule = components[name] as (handle: Handle<object>) => () => JSX.Element
    // The server has no document, and the components look at that.
    vi.stubGlobal('document', undefined)
    try { return await renderToString(<Schedule {...props} />) }
    finally { vi.unstubAllGlobals() }
  },
  async (name, props, container) => {
    const Schedule = components[name] as (handle: Handle<object>) => () => JSX.Element
    const root = createRoot(container)
    root.render(<Schedule {...props} />)
    root.flush()
    return () => root.dispose()
  },
)
