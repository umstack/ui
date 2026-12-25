import { OverflowList } from '@umstack/react/overflow-list'
import { col, Col, type Scene } from '../scene'

const items = [
  { key: 'algorithms', label: 'Algorithms' },
  { key: 'a11y', label: 'Accessibility' },
  { key: 'tokens', label: 'Tokens' },
  { key: 'testing', label: 'Testing', badge: '4' },
  { key: 'systems', label: 'Systems' },
]

export default {
  react: () => (
    <Col>
      <div style={{ inlineSize: 340 }}>
        <OverflowList label="Topics" items={items} maxVisible={2} />
      </div>
    </Col>
  ),
  web: col(
    `<div style="inline-size:340px"><um-overflow-list label="Topics" max-visible="2" items='${JSON.stringify(items)}'></um-overflow-list></div>`,
  ),
  angular: async () => {
    const { UmOverflowList } = await import('@umstack/angular/overflow-list')
    return {
      imports: [UmOverflowList],
      template: col(`<div style="inline-size:340px"><um-overflow-list label="Topics" [maxVisible]="2" [items]="items" /></div>`),
      state: { items },
    }
  },
} satisfies Scene
