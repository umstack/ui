import { Timeline, TimelineItem } from '@umstack/react'
import { colors, each, type Scene } from '../scene'

export default {
  react: () => (
    <Timeline label="Course history">
      {colors.map(color => <TimelineItem key={color} title={color} time="1 September" dateTime="2026-09-01" color={color} current={color === 'primary'}>Draft saved.</TimelineItem>)}
    </Timeline>
  ),
  web: `
    <um-timeline label="Course history">
      ${each(colors, color => `<um-timeline-item title="${color}" time="1 September" date-time="2026-09-01" color="${color}"${color === 'primary' ? ' current' : ''}>Draft saved.</um-timeline-item>`)}
    </um-timeline>`,
} satisfies Scene
