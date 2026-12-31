import { NotificationCenter } from '@umstack/react'
import type { Scene } from '../scene'

const items = [
  { id: 'n1', title: 'Gradebook updated', description: 'Olena Koval posted Week 3 grades.', timestamp: '2m ago', group: 'Today', read: false },
  { id: 'n2', title: 'Syllabus approved', description: 'Department approved Fall 2026 plan.', timestamp: 'Yesterday', group: 'Earlier', read: true },
]

export default {
  viewport: { width: 460, height: 360 },
  react: () => <NotificationCenter items={items} defaultOpen dismissible disableAnimation />,
  web: `<um-notification-center open dismissible items='${JSON.stringify(items)}' disable-animation></um-notification-center>`,
} satisfies Scene
