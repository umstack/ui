import { Timetable } from '@umstack/react'
import { pair, Pair, type Scene } from '../scene'

const days = [
  { id: 'mon', label: 'Monday' },
  { id: 'tue', label: 'Tuesday' },
  { id: 'wed', label: 'Wednesday' },
]
const periods = [
  { id: 'p1', number: 1, startTime: '08:30', endTime: '10:05' },
  { id: 'p2', number: 2, startTime: '10:20', endTime: '11:55' },
]
const entries = [
  { id: 'alg', day: 'mon', period: 'p1', title: 'Linear Algebra', room: 'Room 204', teacher: 'O. Koval', color: 'primary' as const },
  { id: 'phys', day: 'mon', period: 'p1', title: 'Physics', room: 'Room 204', teacher: 'I. Bondar', color: 'warning' as const },
  { id: 'hist', day: 'tue', period: 'p2', title: 'History', room: 'Room 108', teacher: 'M. Savchenko', color: 'success' as const },
]

export default {
  react: () => (
    <Pair>
      <Timetable label="Editable timetable" days={days} periods={periods} entries={entries} />
      <Timetable label="Read-only timetable" readOnly hideRoomFilter days={days} periods={periods} entries={entries} />
    </Pair>
  ),
  web: pair(
    `<um-timetable style="display:block" label="Editable timetable" days='${JSON.stringify(days)}' periods='${JSON.stringify(periods)}' entries='${JSON.stringify(entries)}'></um-timetable>`,
    `<um-timetable style="display:block" label="Read-only timetable" read-only hide-room-filter days='${JSON.stringify(days)}' periods='${JSON.stringify(periods)}' entries='${JSON.stringify(entries)}'></um-timetable>`,
  ),
} satisfies Scene
