import { BottomNav } from '@umstack/react'
import type { Scene } from '../scene'

const items = [
  { value: 'courses', label: 'Courses', href: '#courses', icon: 'M4 6h16M4 12h16M4 18h10' },
  { value: 'schedule', label: 'Schedule', href: '#schedule', icon: 'M4 6h16v14H4ZM4 10h16', badge: 2 },
  { value: 'inbox', label: 'Inbox', href: '#inbox', icon: 'M4 6h16v12H4ZM4 7l8 6 8-6', badge: 9 },
  { value: 'profile', label: 'Profile', href: '#profile', icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 20a8 8 0 0 1 16 0' },
]

export default {
  react: () => (
    <div style={{ inlineSize: '24rem' }}>
      <BottomNav position="static" label="Phone tabs" items={items} defaultValue="courses" />
    </div>
  ),
  web: `<div style="inline-size:24rem"><um-bottom-nav position="static" label="Phone tabs" default-value="courses" items='${JSON.stringify(items)}'></um-bottom-nav></div>`,
} satisfies Scene
