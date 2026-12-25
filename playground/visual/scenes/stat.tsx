import { Stat } from '@umstack/react'
import { pair, Pair, type Scene } from '../scene'

export default {
  react: () => (
    <Pair>
      <Stat label="Enrolments" value="72" description="Across all courses" trend="8 more this week" direction="up" tone="success" />
      <Stat label="Withdrawals" value="4" trend="2 fewer" direction="down" tone="danger" variant="metric" accentValue />
      <Stat label="Waiting" value="11" variant="panel" />
    </Pair>
  ),
  web: pair(
    '<um-stat label="Enrolments" value="72" description="Across all courses" trend="8 more this week" direction="up" tone="success"></um-stat>',
    '<um-stat label="Withdrawals" value="4" trend="2 fewer" direction="down" tone="danger" variant="metric" accent-value></um-stat>',
    '<um-stat label="Waiting" value="11" variant="panel"></um-stat>',
  ),
} satisfies Scene
