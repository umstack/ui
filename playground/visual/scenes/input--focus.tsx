import { Input } from '@umstack/react'
import type { Scene } from '../scene'

export default {
  steps: [{ press: 'Tab' }],
  react: () => <Input label="Course title" variant="bordered" color="primary" />,
  web: '<um-input label="Course title" variant="bordered" color="primary"></um-input>',
} satisfies Scene
