import { ResourcePlanner } from '@umstack/react'
import { pair, Pair, type Scene } from '../scene'

const resources = [
  { id: 'room-204', name: 'Room 204', group: 'Rooms', capacity: 60 },
  { id: 'lab-305', name: 'Lab 305', group: 'Rooms', capacity: 24 },
  { id: 'olena', name: 'Olena Koval', group: 'Faculty', subtitle: 'Mathematics' },
]
const allocations = [
  { id: 'a1', resourceId: 'room-204', title: 'Linear Algebra', start: '2026-09-15T09:00', end: '2026-09-15T11:00', color: 'primary' as const },
  { id: 'a2', resourceId: 'room-204', title: 'Physics', start: '2026-09-15T10:00', end: '2026-09-15T12:00', color: 'warning' as const },
  { id: 'a3', resourceId: 'olena', title: 'Office hours', start: '2026-09-15T13:00', end: '2026-09-15T15:00', color: 'success' as const },
]

export default {
  react: () => (
    <Pair>
      <ResourcePlanner label="Day planner" resources={resources} allocations={allocations} defaultView="day" defaultDate="2026-09-15" today="2026-09-15" startHour={8} endHour={18} locale="en-US" timeZone="UTC" />
      <ResourcePlanner label="Week planner" readOnly resources={resources} allocations={allocations} defaultView="week" defaultDate="2026-09-15" today="2026-09-15" locale="en-US" timeZone="UTC" />
    </Pair>
  ),
  web: pair(
    `<um-resource-planner style="display:block" label="Day planner" default-view="day" default-date="2026-09-15" today="2026-09-15" start-hour="8" end-hour="18" locale="en-US" time-zone="UTC" resources='${JSON.stringify(resources)}' allocations='${JSON.stringify(allocations)}'></um-resource-planner>`,
    `<um-resource-planner style="display:block" label="Week planner" read-only default-view="week" default-date="2026-09-15" today="2026-09-15" locale="en-US" time-zone="UTC" resources='${JSON.stringify(resources)}' allocations='${JSON.stringify(allocations)}'></um-resource-planner>`,
  ),
} satisfies Scene
