import { PullToRefresh } from '@umstack/react'
import type { Scene } from '../scene'

export default {
  viewport: { width: 460, height: 180 },
  react: () => (
    <PullToRefresh showRefreshButton disableAnimation>
      <div style={{ padding: '0.75rem' }}>Course announcements feed</div>
    </PullToRefresh>
  ),
  web: `
    <um-pull-to-refresh show-refresh-button disable-animation>
      <div style="padding:0.75rem">Course announcements feed</div>
    </um-pull-to-refresh>`,
} satisfies Scene
