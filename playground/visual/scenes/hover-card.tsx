import { HoverCard } from '@umstack/react'
import type { Scene } from '../scene'

export default {
  viewport: { width: 420, height: 220 },
  react: () => (
    <HoverCard defaultOpen label="About Olena" content={<span><strong>Olena Kovalenko</strong><br />Professor, Computer Science</span>}><a href="#olena">Olena Kovalenko</a></HoverCard>
  ),
  web:
    '<um-hover-card default-open label="About Olena"><a href="#olena">Olena Kovalenko</a><span slot="content"><strong>Olena Kovalenko</strong><br>Professor, Computer Science</span></um-hover-card>',
} satisfies Scene
