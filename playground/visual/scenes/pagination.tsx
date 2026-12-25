import { Pagination } from '@umstack/react'
import { col, Col, each, sizes, type Scene } from '../scene'

export default {
  react: () => (
    <Col>
      {sizes.map(size => <Pagination key={size} label={size} size={size} total={12} defaultPage={6} showControls />)}
      <Pagination label="Compact" total={5} defaultPage={1} compact showControls color="secondary" radius="full" />
      <Pagination label="Disabled" total={5} defaultPage={2} disabled />
    </Col>
  ),
  web: col(
    each(sizes, size => `<um-pagination label="${size}" size="${size}" total="12" page="6" show-controls></um-pagination>`),
    '<um-pagination label="Compact" total="5" page="1" compact show-controls color="secondary" radius="full"></um-pagination>',
    '<um-pagination label="Disabled" total="5" page="2" disabled></um-pagination>',
  ),
} satisfies Scene
