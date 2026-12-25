import { act, StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import { agendaListContract } from '../../core/test-support/agenda-list-contract.js'
import { eventCalendarContract, sampleCalendarEvents } from '../../core/test-support/event-calendar-contract.js'
import { ganttChartContract } from '../../core/test-support/gantt-chart-contract.js'
import { resourcePlannerContract } from '../../core/test-support/resource-planner-contract.js'
import { scheduleServerContract } from '../../core/test-support/schedule-server-contract.js'
import { timetableContract } from '../../core/test-support/timetable-contract.js'
import { AgendaList } from '../src/agenda-list.js'
import { EventCalendar } from '../src/event-calendar.js'
import { GanttChart } from '../src/gantt-chart.js'
import { ResourcePlanner } from '../src/resource-planner.js'
import { Timetable } from '../src/timetable.js'

const testGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
const runAct = async (fn: () => void | Promise<void>) => {
  testGlobal.IS_REACT_ACT_ENVIRONMENT = true
  try {
    await act(fn)
  } finally {
    delete testGlobal.IS_REACT_ACT_ENVIRONMENT
  }
}

function makeHarness<P extends object>(Component: (props: P) => React.JSX.Element) {
  return async (initial: P) => {
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)
    let current = initial
    const draw = () => runAct(async () => { root.render(<StrictMode><Component {...current} /></StrictMode>) })
    await draw()
    return {
      container,
      flush: () => runAct(async () => { await Promise.resolve() }),
      update: async (next: Partial<P>) => {
        current = { ...current, ...next }
        await draw()
      },
      destroy: () => runAct(async () => { root.unmount() }),
    }
  }
}

eventCalendarContract('React', makeHarness(EventCalendar))
timetableContract('React', makeHarness(Timetable))
agendaListContract('React', makeHarness(AgendaList))
ganttChartContract('React', makeHarness(GanttChart))
resourcePlannerContract('React', makeHarness(ResourcePlanner))

const components = { AgendaList, EventCalendar, GanttChart, ResourcePlanner, Timetable }
scheduleServerContract(
  'React',
  async (name, props) => {
    const Schedule = components[name] as (props: object) => React.JSX.Element
    return renderToString(<Schedule {...props} />)
  },
  async (name, props, container) => {
    const Schedule = components[name] as (props: object) => React.JSX.Element
    let root!: ReturnType<typeof hydrateRoot>
    await runAct(async () => { root = hydrateRoot(container, <StrictMode><Schedule {...props} /></StrictMode>) })
    return () => runAct(async () => { root.unmount() })
  },
)

afterEach(() => document.body.replaceChildren())

it('hydrates EventCalendar from SSR without errors and forwards ref and attributes', async () => {
  const ref = vi.fn()
  const app = <EventCalendar id="cal-ssr" label="Calendar" events={sampleCalendarEvents} defaultDate="2026-09-15" ref={ref} />
  const container = document.createElement('div')
  container.innerHTML = renderToString(app)
  document.body.append(container)
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  let root!: ReturnType<typeof hydrateRoot>
  await runAct(async () => { root = hydrateRoot(container, app) })
  const section = container.querySelector<HTMLElement>('#cal-ssr')!
  expect(ref).toHaveBeenCalledWith(section)
  expect(section.querySelector('.event-calendar-toolbar')).not.toBeNull()
  expect(error).not.toHaveBeenCalled()
  error.mockRestore()
  await runAct(async () => { root.unmount() })
})
