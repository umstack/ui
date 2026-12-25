import { OrgChart } from '@umstack/react'
import { pair, Pair, type Scene } from '../scene'

const items = [
  {
    value: 'rector',
    label: 'Olena Kovalenko',
    title: 'Rector',
    department: 'Administration',
    badge: 'Executive',
    children: [
      {
        value: 'dean-cs',
        label: 'Taras Melnyk',
        title: 'Dean of Computer Science',
        children: [{ value: 'ai', label: 'Iryna Bondar', title: 'Chair of AI Systems' }],
      },
      { value: 'dean-math', label: 'Nataliia Tkachenko', title: 'Dean of Mathematics' },
    ],
  },
]

export default {
  react: () => (
    <Pair>
      <OrgChart label="University leadership" items={items} searchable />
      <OrgChart label="University leadership" items={items} orientation="horizontal" />
    </Pair>
  ),
  web: pair(
    `<um-org-chart style="display:block" label="University leadership" searchable items='${JSON.stringify(items)}'></um-org-chart>`,
    `<um-org-chart style="display:block" label="University leadership" orientation="horizontal" items='${JSON.stringify(items)}'></um-org-chart>`,
  ),
} satisfies Scene
