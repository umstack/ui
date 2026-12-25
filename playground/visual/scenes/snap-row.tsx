import { SnapRow } from '@umstack/react/snap-row'
import { col, Col, type Scene } from '../scene'

const box = 'padding:0.75rem;border:1px solid var(--um-divider);border-radius:8px;background:var(--um-content1)'

export default {
  react: () => (
    <Col>
      <SnapRow label="Modules" itemWidth={200} gap={12}>
        <article style={{ padding: '0.75rem', border: '1px solid var(--um-divider)', borderRadius: 8 }}>Linear Algebra</article>
        <article style={{ padding: '0.75rem', border: '1px solid var(--um-divider)', borderRadius: 8 }}>Algorithms</article>
        <article style={{ padding: '0.75rem', border: '1px solid var(--um-divider)', borderRadius: 8 }}>Accessibility</article>
      </SnapRow>
    </Col>
  ),
  web: col(`<um-snap-row label="Modules" item-width="200" gap="12"><article style="${box}">Linear Algebra</article><article style="${box}">Algorithms</article><article style="${box}">Accessibility</article></um-snap-row>`),
  angular: async () => {
    const { UmSnapRow } = await import('@umstack/angular/snap-row')
    return {
      imports: [UmSnapRow],
      template: col(`<um-snap-row label="Modules" [itemWidth]="200" [gap]="12"><article style="${box}">Linear Algebra</article><article style="${box}">Algorithms</article><article style="${box}">Accessibility</article></um-snap-row>`),
    }
  },
} satisfies Scene
