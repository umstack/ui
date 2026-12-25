import { AgendaList } from '@umstack/react'
import { pair, Pair, type Scene } from '../scene'

const events = [
  { id: 'all', title: 'Registration', start: '2026-09-15', end: '2026-09-16', allDay: true, color: 'secondary' as const },
  { id: 'lec', title: 'Linear Algebra', start: '2026-09-15T09:00', end: '2026-09-15T10:30', location: 'Room 204', color: 'primary' as const },
  { id: 'night', title: 'Overnight Sprint', start: '2026-09-15T22:00', end: '2026-09-16T01:30', color: 'warning' as const },
]

export default {
  react: () => (
    <Pair>
      <AgendaList label="Upcoming agenda" events={events} today="2026-09-15" locale="en-US" timeZone="UTC" />
      <AgendaList label="Empty agenda" events={[]} locale="en-US" timeZone="UTC" />
    </Pair>
  ),
  web: pair(
    `<um-agenda-list style="display:block" label="Upcoming agenda" today="2026-09-15" locale="en-US" time-zone="UTC" events='${JSON.stringify(events)}'></um-agenda-list>`,
    `<um-agenda-list style="display:block" label="Empty agenda" locale="en-US" time-zone="UTC" events='[]'></um-agenda-list>`,
  ),
} satisfies Scene
