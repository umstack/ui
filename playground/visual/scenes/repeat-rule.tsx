import { RepeatRule } from '@umstack/react'
import { pair, Pair, type Scene } from '../scene'

export default {
  react: () => (
    <Pair>
      <RepeatRule label="Every second Monday" locale="en-US" startDate="2026-01-05" defaultValue="FREQ=WEEKLY;INTERVAL=2;BYDAY=MO;UNTIL=20260630" unavailableDates={['2026-01-19']} />
      <RepeatRule label="Правило повторення" locale="uk-UA" startDate="2026-01-05" defaultValue="FREQ=WEEKLY;INTERVAL=2;BYDAY=MO;UNTIL=20260630" />
    </Pair>
  ),
  web: pair(
    `<um-repeat-rule label="Every second Monday" locale="en-US" start-date="2026-01-05" default-value="FREQ=WEEKLY;INTERVAL=2;BYDAY=MO;UNTIL=20260630" unavailable-dates='["2026-01-19"]'></um-repeat-rule>`,
    '<um-repeat-rule label="Правило повторення" locale="uk-UA" start-date="2026-01-05" default-value="FREQ=WEEKLY;INTERVAL=2;BYDAY=MO;UNTIL=20260630"></um-repeat-rule>',
  ),
} satisfies Scene
