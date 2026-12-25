import { MonthPicker } from '@umstack/react'
import { pair, Pair, type Scene } from '../scene'

export default {
  react: () => (
    <Pair>
      <MonthPicker label="Billing month" locale="en-US" defaultValue="2026-09" min="2026-01" max="2026-12" unavailableMonths={['2026-08']} clearable />
      <MonthPicker label="Українська" locale="uk-UA" defaultValue="2026-09" />
      <MonthPicker label="With error" locale="en-US" defaultValue="2026-05" errorMessage="This period is closed" />
      <MonthPicker label="Disabled" locale="en-US" defaultValue="2026-09" disabled />
    </Pair>
  ),
  web: pair(
    `<um-month-picker label="Billing month" locale="en-US" default-value="2026-09" min="2026-01" max="2026-12" unavailable-months='["2026-08"]' clearable></um-month-picker>`,
    '<um-month-picker label="Українська" locale="uk-UA" default-value="2026-09"></um-month-picker>',
    '<um-month-picker label="With error" locale="en-US" default-value="2026-05" error-message="This period is closed"></um-month-picker>',
    '<um-month-picker label="Disabled" locale="en-US" default-value="2026-09" disabled></um-month-picker>',
  ),
} satisfies Scene
