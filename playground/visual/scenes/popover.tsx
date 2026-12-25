import { Button, Popover } from '@umstack/react'
import type { Scene } from '../scene'

export default {
  viewport: { width: 320, height: 180 },
  steps: [{ click: '.btn' }],
  react: () => <Popover trigger={<Button>Details</Button>} aria-label="Details" showArrow>Enrolment closes on Friday.</Popover>,
  web: '<um-popover show-arrow><um-button slot="trigger">Details</um-button>Enrolment closes on Friday.</um-popover>',
} satisfies Scene
