import { Calendar } from '@umstack/react'
import type { Scene } from '../scene'

// The fixed clock makes 15 September 2026 today.
export default {
  react: () => <Calendar label="Travel dates" defaultValue="2026-09-23" min="2026-09-07" locale="en-US" color="primary" showMonthAndYearPickers />,
  web: '<um-calendar label="Travel dates" default-value="2026-09-23" min="2026-09-07" locale="en-US" color="primary" show-month-and-year-pickers></um-calendar>',
} satisfies Scene
