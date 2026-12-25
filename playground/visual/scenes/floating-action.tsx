import { FloatingAction } from '@umstack/react'
import type { Scene } from '../scene'

export default {
  viewport: { width: 360, height: 160 },
  react: () => (
    <>
      <FloatingAction label="Add course" extended placement="bottom-end" color="primary" icon="+" />
      <FloatingAction label="Help" placement="bottom-start" icon="?" />
    </>
  ),
  web: `
    <um-floating-action label="Add course" extended placement="bottom-end" color="primary"><span slot="icon">+</span></um-floating-action>
    <um-floating-action label="Help" placement="bottom-start"><span slot="icon">?</span></um-floating-action>`,
} satisfies Scene
