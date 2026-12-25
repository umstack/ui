import { SessionWarning } from '@umstack/react'
import type { Scene } from '../scene'

export default {
  viewport: { width: 520, height: 300 },
  react: () => (
    <SessionWarning
      open
      remainingSeconds={45}
      totalSeconds={60}
      disableAnimation
    />
  ),
  web: `
    <um-session-warning
      open
      remaining-seconds="45"
      total-seconds="60"
      disable-animation
    ></um-session-warning>`,
} satisfies Scene
