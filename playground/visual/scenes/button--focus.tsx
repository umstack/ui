import { Button } from '@umstack/react'
import type { Scene } from '../scene'

export default {
  steps: [{ press: 'Tab' }],
  react: () => <Button color="primary">Focused</Button>,
  web: '<um-button color="primary">Focused</um-button>',
} satisfies Scene
