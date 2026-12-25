import { flushSync, mount, tick, unmount } from 'svelte'
import { agendaListContract } from '../../core/test-support/agenda-list-contract.js'
import { eventCalendarContract } from '../../core/test-support/event-calendar-contract.js'
import { ganttChartContract } from '../../core/test-support/gantt-chart-contract.js'
import { resourcePlannerContract } from '../../core/test-support/resource-planner-contract.js'
import { timetableContract } from '../../core/test-support/timetable-contract.js'
import Harness from './SchedulesHarness.svelte'

type Kind = 'event-calendar' | 'timetable' | 'agenda-list' | 'gantt-chart' | 'resource-planner'

function makeHarness<P extends object>(kind: Kind) {
  return async (initial: P) => {
    const container = document.createElement('div')
    document.body.append(container)
    const app = mount(Harness, { target: container, props: { kind, initial } })
    const flush = async () => { flushSync(); await tick(); flushSync() }
    await flush()
    let destroyed = false
    return {
      container,
      flush,
      destroy: () => {
        if (destroyed) return
        destroyed = true
        return unmount(app)
      },
      async update(next: Partial<P>) {
        app.update(next)
        await flush()
      },
    }
  }
}

eventCalendarContract('Svelte', makeHarness('event-calendar'))
timetableContract('Svelte', makeHarness('timetable'))
agendaListContract('Svelte', makeHarness('agenda-list'))
ganttChartContract('Svelte', makeHarness('gantt-chart'))
resourcePlannerContract('Svelte', makeHarness('resource-planner'))
