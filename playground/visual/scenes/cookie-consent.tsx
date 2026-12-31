import { CookieConsent } from '@umstack/react'
import type { Scene } from '../scene'

export default {
  viewport: { width: 560, height: 340 },
  react: () => <CookieConsent defaultOpen modal disableAnimation />,
  web: `<um-cookie-consent open modal disable-animation></um-cookie-consent>`,
} satisfies Scene
