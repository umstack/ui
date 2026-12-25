import { Masonry } from '@umstack/react/masonry'
import { col, Col, type Scene } from '../scene'

const box = 'padding:0.75rem;border:1px solid var(--um-divider);border-radius:8px;background:var(--um-content1)'

export default {
  react: () => (
    <Col>
      <Masonry columns={3} gap={12}>
        <article style={{ padding: '0.75rem', border: '1px solid var(--um-divider)', borderRadius: 8 }}>1. Short note</article>
        <article style={{ padding: '0.75rem', border: '1px solid var(--um-divider)', borderRadius: 8 }}>2. Taller card with extra details spanning multiple lines to test uneven heights.</article>
        <article style={{ padding: '0.75rem', border: '1px solid var(--um-divider)', borderRadius: 8 }}>3. Medium note</article>
        <article style={{ padding: '0.75rem', border: '1px solid var(--um-divider)', borderRadius: 8 }}>4. Fourth item</article>
      </Masonry>
    </Col>
  ),
  web: col(`<um-masonry columns="3" gap="12"><article style="${box}">1. Short note</article><article style="${box}">2. Taller card with extra details spanning multiple lines to test uneven heights.</article><article style="${box}">3. Medium note</article><article style="${box}">4. Fourth item</article></um-masonry>`),
  angular: async () => {
    const { UmMasonry } = await import('@umstack/angular/masonry')
    return {
      imports: [UmMasonry],
      template: col(`<um-masonry [columns]="3" [gap]="12"><article style="${box}">1. Short note</article><article style="${box}">2. Taller card with extra details spanning multiple lines to test uneven heights.</article><article style="${box}">3. Medium note</article><article style="${box}">4. Fourth item</article></um-masonry>`),
    }
  },
} satisfies Scene
