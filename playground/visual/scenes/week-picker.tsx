import { WeekPicker } from '@umstack/react'
import { pair, Pair, type Scene } from '../scene'

export default {
  react: () => (
    <Pair>
      <WeekPicker label="ISO year boundary (uk-UA)" locale="uk-UA" defaultValue="2026-W53" clearable />
      <WeekPicker label="Sunday first (en-US)" locale="en-US" firstDayOfWeek="sun" defaultValue="2026-W01" unavailableWeeks={['2026-W02']} />
    </Pair>
  ),
  web: pair(
    '<um-week-picker label="ISO year boundary (uk-UA)" locale="uk-UA" default-value="2026-W53" clearable></um-week-picker>',
    `<um-week-picker label="Sunday first (en-US)" locale="en-US" first-day-of-week="sun" default-value="2026-W01" unavailable-weeks='["2026-W02"]'></um-week-picker>`,
  ),
} satisfies Scene
