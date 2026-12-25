import { Spacer } from '@umstack/react'
import type { Scene } from '../scene'

export default {
  react: () => <div>Above<Spacer y="2rem" />Below<Spacer x="4rem" inline />Beside</div>,
  web: '<div>Above<um-spacer y="2rem"></um-spacer>Below<um-spacer x="4rem" inline></um-spacer>Beside</div>',
} satisfies Scene
