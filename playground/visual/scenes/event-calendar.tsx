import { EventCalendar } from '@umstack/react'
import { pair, Pair, type Scene } from '../scene'

const events = [
  { id: 'conf', title: 'Faculty conference', start: '2026-09-14', end: '2026-09-16', allDay: true, color: 'secondary' as const },
  { id: 'lec', title: 'Linear Algebra', start: '2026-09-15T09:00', end: '2026-09-15T11:00', color: 'primary' as const },
  { id: 'sem', title: 'Discrete Math', start: '2026-09-15T09:30', end: '2026-09-15T10:30', color: 'success' as const },
  { id: 'sprint', title: 'Overnight Sprint', start: '2026-09-15T22:00', end: '2026-09-16T01:00', color: 'warning' as const },
]

export default {
  react: () => (
    <Pair>
      <EventCalendar label="Week view" events={events} defaultView="week" defaultDate="2026-09-15" today="2026-09-15" startHour={8} endHour={24} locale="en-US" timeZone="UTC" />
      <EventCalendar label="Month view" readOnly showWeekNumbers events={events} defaultView="month" defaultDate="2026-09-15" today="2026-09-15" locale="en-US" timeZone="UTC" />
    </Pair>
  ),
  web: pair(
    `<um-event-calendar style="display:block" label="Week view" default-view="week" default-date="2026-09-15" today="2026-09-15" start-hour="8" end-hour="24" locale="en-US" time-zone="UTC" events='${JSON.stringify(events)}'></um-event-calendar>`,
    `<um-event-calendar style="display:block" label="Month view" read-only show-week-numbers default-view="month" default-date="2026-09-15" today="2026-09-15" locale="en-US" time-zone="UTC" events='${JSON.stringify(events)}'></um-event-calendar>`,
  ),
} satisfies Scene
