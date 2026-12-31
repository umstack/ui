import type { NotificationItem, ShortcutGroup, SwipeActionItem } from '@umstack/core'

export const sampleNotifications: NotificationItem[] = [
  { id: 'n1', title: 'Gradebook updated', description: 'Olena Koval posted Week 3 grades.', timestamp: '2m ago', group: 'Today', read: false },
  { id: 'n2', title: 'New student joined', description: 'Taras Shevchenko enrolled in Algebra.', timestamp: '18m ago', group: 'Today', read: false },
  { id: 'n3', title: 'Syllabus approved', description: 'Department approved Fall 2026 plan.', timestamp: 'Yesterday', group: 'Earlier', read: true },
]

export const sampleShortcuts: ShortcutGroup[] = [
  {
    title: 'Navigation',
    items: [
      { keys: 'mod+k', label: 'Open command palette', description: 'Search actions and pages' },
      { keys: '?', label: 'Keyboard shortcuts', description: 'Show this reference sheet' },
    ],
  },
  {
    title: 'Editing',
    items: [
      { keys: 'mod+s', label: 'Save draft' },
      { keys: 'escape', label: 'Close active overlay' },
    ],
  },
]

export const sampleSwipeLeading: SwipeActionItem[] = [
  { id: 'pin', label: 'Pin', color: 'primary' },
]
export const sampleSwipeTrailing: SwipeActionItem[] = [
  { id: 'archive', label: 'Archive', color: 'warning' },
  { id: 'delete', label: 'Delete', destructive: true },
]
