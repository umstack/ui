import { AutoHideHeader } from '@umstack/react/auto-hide-header'
import { col, Col, type Scene } from '../scene'

export default {
  react: () => (
    <Col>
      <div style={{ blockSize: 140, overflowY: 'auto', border: '1px solid var(--um-divider)', borderRadius: 8 }}>
        <AutoHideHeader scrollTarget="nearest" bordered blurred><strong>Course Reader</strong></AutoHideHeader>
        <p style={{ padding: '0.75rem' }}>Scrollable body content.</p>
      </div>
    </Col>
  ),
  web: col('<div style="block-size:140px;overflow-y:auto;border:1px solid var(--um-divider);border-radius:8px"><um-auto-hide-header scroll-target="nearest" bordered blurred><strong>Course Reader</strong></um-auto-hide-header><p style="padding:0.75rem">Scrollable body content.</p></div>'),
  angular: async () => {
    const { UmAutoHideHeader } = await import('@umstack/angular/auto-hide-header')
    return {
      imports: [UmAutoHideHeader],
      template: col('<div style="block-size:140px;overflow-y:auto;border:1px solid var(--um-divider);border-radius:8px"><um-auto-hide-header scrollTarget="nearest" [bordered]="true" [blurred]="true"><strong>Course Reader</strong></um-auto-hide-header><p style="padding:0.75rem">Scrollable body content.</p></div>'),
    }
  },
} satisfies Scene
