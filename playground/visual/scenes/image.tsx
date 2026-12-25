import { Image } from '@umstack/react'
import { row, Row, type Scene } from '../scene'

export default {
  react: () => (
    <Row>
      <Image src="/avatar-demo.svg" alt="Portrait" width={96} height={96} />
      <Image src="/avatar-demo.svg" alt="Portrait" width={96} height={96} radius="full" shadow="md" />
      <Image src="/avatar-demo.svg" alt="Portrait" width={96} height={96} radius="none" />
    </Row>
  ),
  web: row(
    '<um-image src="/avatar-demo.svg" alt="Portrait" width="96" height="96"></um-image>',
    '<um-image src="/avatar-demo.svg" alt="Portrait" width="96" height="96" radius="full" shadow="md"></um-image>',
    '<um-image src="/avatar-demo.svg" alt="Portrait" width="96" height="96" radius="none"></um-image>',
  ),
} satisfies Scene
