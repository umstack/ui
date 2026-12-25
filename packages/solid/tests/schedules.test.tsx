import { createSignal, flush as flushSolid } from 'solid-js'
import { render } from '@solidjs/web'
import type { JSX } from '@solidjs/web'
import { agendaListContract } from '../../core/test-support/agenda-list-contract.js'
import { eventCalendarContract } from '../../core/test-support/event-calendar-contract.js'
import { ganttChartContract } from '../../core/test-support/gantt-chart-contract.js'
import { resourcePlannerContract } from '../../core/test-support/resource-planner-contract.js'
import { timetableContract } from '../../core/test-support/timetable-contract.js'
import { AgendaList } from '../src/agenda-list.js'
import { EventCalendar } from '../src/event-calendar.js'
import { GanttChart } from '../src/gantt-chart.js'
import { ResourcePlanner } from '../src/resource-planner.js'
import { Timetable } from '../src/timetable.js'

function makeHarness<P extends object>(renderEl: (props: () => P) => JSX.Element) {
  return async (initial: P) => {
    const container = document.createElement('div')
    document.body.append(container)
    const [box, setBox] = createSignal({ value: initial })
    const destroy = render(() => renderEl(() => box().value), container)
    const flush = async () => { flushSolid(); await Promise.resolve(); await Promise.resolve() }
    await flush()
    return {
      container,
      flush,
      destroy,
      async update(next: Partial<P>) {
        setBox(previous => ({ value: { ...previous.value, ...next } }))
        await flush()
      },
    }
  }
}

eventCalendarContract('Solid', makeHarness(props => <EventCalendar {...props()} />))
timetableContract('Solid', makeHarness(props => <Timetable {...props()} />))
agendaListContract('Solid', makeHarness(props => <AgendaList {...props()} />))
ganttChartContract('Solid', makeHarness(props => <GanttChart {...props()} />))
resourcePlannerContract('Solid', makeHarness(props => <ResourcePlanner {...props()} />))
