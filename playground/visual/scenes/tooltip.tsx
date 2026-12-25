import { Button, Tooltip } from '@umstack/react'
import type { Scene } from '../scene'

export default {
  viewport: { width: 320, height: 140 },
  steps: [{ hover: '.btn' }],
  react: () => <Tooltip content="Downloads a CSV file" placement="bottom" delay={0} showArrow><Button>Export roster</Button></Tooltip>,
  web: '<um-tooltip content="Downloads a CSV file" placement="bottom" delay="0" show-arrow><um-button>Export roster</um-button></um-tooltip>',
} satisfies Scene
