import { AccountSwitcher } from '@umstack/react'
import type { Scene } from '../scene'

const items = [
  { value: 'knu', name: 'Kyiv University', subtitle: 'Administrator', group: 'Organizations', badge: 'Edu' },
  { value: 'lviv', name: 'Lviv Polytechnic', subtitle: 'Instructor', group: 'Organizations', href: '#lviv' },
  { value: 'personal', name: 'Olena Koval', subtitle: 'olena@example.edu', group: 'Accounts' },
]

const actions = [
  { value: 'create', label: 'Create organization' },
]

export default {
  react: () => (
    <div style={{ inlineSize: '20rem', minBlockSize: '18rem' }}>
      <AccountSwitcher items={items} actions={actions} defaultValue="knu" searchable />
    </div>
  ),
  web: `<div style="inline-size:20rem;min-block-size:18rem"><um-account-switcher default-value="knu" searchable items='${JSON.stringify(items)}' actions='${JSON.stringify(actions)}'></um-account-switcher></div>`,
  steps: [{ click: '.account-switcher-trigger' }],
} satisfies Scene
