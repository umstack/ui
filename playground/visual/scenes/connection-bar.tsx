import { ConnectionBar } from '@umstack/react'
import type { Scene } from '../scene'

export default {
  viewport: { width: 520, height: 140 },
  react: () => (
    <ConnectionBar
      status="offline"
      placement="inline"
      retryLabel="Retry"
      disableAnimation
    />
  ),
  web: `
    <um-connection-bar
      status="offline"
      placement="inline"
      retry-label="Retry"
      disable-animation
    ></um-connection-bar>`,
} satisfies Scene
