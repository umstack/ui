import { Skeleton } from '@umstack/react'
import { col, Col, type Scene } from '../scene'

export default {
  react: () => (
    <Col>
      <Skeleton radius="md"><div style={{ blockSize: 32 }}>Loading</div></Skeleton>
      <Skeleton radius="full"><div style={{ blockSize: 16 }}>Loading</div></Skeleton>
      <Skeleton isLoaded>Loaded content</Skeleton>
    </Col>
  ),
  web: col(
    '<um-skeleton radius="md"><div style="block-size: 32px">Loading</div></um-skeleton>',
    '<um-skeleton radius="full"><div style="block-size: 16px">Loading</div></um-skeleton>',
    '<um-skeleton loaded>Loaded content</um-skeleton>',
  ),
} satisfies Scene
