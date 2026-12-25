import { Button } from '@umstack/react'
import type { Scene } from '../scene'

export default {
  steps: [{ hover: '.btn' }],
  react: () => <Button color="primary">Hovered</Button>,
  web: '<um-button color="primary">Hovered</um-button>',
} satisfies Scene
