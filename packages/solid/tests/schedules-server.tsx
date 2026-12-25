import { renderToString } from '@solidjs/web'
import type { JSX } from '@solidjs/web'
import { AgendaList } from '../src/agenda-list.js'
import { EventCalendar } from '../src/event-calendar.js'
import { GanttChart } from '../src/gantt-chart.js'
import { ResourcePlanner } from '../src/resource-planner.js'
import { Timetable } from '../src/timetable.js'

const schedules = { AgendaList, EventCalendar, GanttChart, ResourcePlanner, Timetable }

/** Runs in Vite's server build, where Solid writes strings instead of elements. */
export function renderSchedule(name: keyof typeof schedules, props: object): string {
  const Schedule = schedules[name] as (props: object) => JSX.Element
  return renderToString(() => <Schedule {...props} />)
}
