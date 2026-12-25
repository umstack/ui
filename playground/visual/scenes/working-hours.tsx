import { defaultWorkingHours } from '@umstack/core'
import { WorkingHours } from '@umstack/react'
import { pair, Pair, type Scene } from '../scene'

const schedule = {
  ...defaultWorkingHours(),
  mon: { closed: false, shifts: [{ start: '09:00', end: '13:00' }, { start: '14:00', end: '18:00' }] },
  fri: { closed: false, shifts: [{ start: '22:00', end: '06:00' }] },
}

export default {
  react: () => (
    <Pair>
      <WorkingHours label="Clinic hours" locale="en-US" defaultValue={schedule} />
    </Pair>
  ),
  web: pair(
    `<um-working-hours label="Clinic hours" locale="en-US" default-value='${JSON.stringify(schedule)}'></um-working-hours>`,
  ),
} satisfies Scene
