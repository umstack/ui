import { createApp, createSSRApp, h, nextTick, shallowReactive, type Component } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { agendaListContract } from '../../core/test-support/agenda-list-contract.js'
import { eventCalendarContract } from '../../core/test-support/event-calendar-contract.js'
import { ganttChartContract } from '../../core/test-support/gantt-chart-contract.js'
import { resourcePlannerContract } from '../../core/test-support/resource-planner-contract.js'
import { scheduleServerContract } from '../../core/test-support/schedule-server-contract.js'
import { timetableContract } from '../../core/test-support/timetable-contract.js'
import { AgendaList } from '../src/agenda-list.js'
import { EventCalendar } from '../src/event-calendar.js'
import { GanttChart } from '../src/gantt-chart.js'
import { ResourcePlanner } from '../src/resource-planner.js'
import { Timetable } from '../src/timetable.js'

function makeHarness<P extends object>(Comp: Component) {
  return async (initial: P) => {
    const container = document.createElement('div')
    document.body.append(container)
    const state = shallowReactive({ ...initial })
    const app = createApp({ render: () => h(Comp, { ...state }) })
    app.mount(container)
    const flush = async () => { await nextTick(); await nextTick() }
    await flush()
    return {
      container,
      flush,
      destroy: () => app.unmount(),
      async update(next: Partial<P>) {
        Object.assign(state, next)
        await flush()
      },
    }
  }
}

eventCalendarContract('Vue', makeHarness(EventCalendar))
timetableContract('Vue', makeHarness(Timetable))
agendaListContract('Vue', makeHarness(AgendaList))
ganttChartContract('Vue', makeHarness(GanttChart))
resourcePlannerContract('Vue', makeHarness(ResourcePlanner))

const components: Record<string, Component> = { AgendaList, EventCalendar, GanttChart, ResourcePlanner, Timetable }
scheduleServerContract(
  'Vue',
  (name, props) => renderToString(createSSRApp({ render: () => h(components[name]!, props) })),
  async (name, props, container) => {
    const app = createSSRApp({ render: () => h(components[name]!, props) })
    app.mount(container)
    await nextTick()
    return () => app.unmount()
  },
)
