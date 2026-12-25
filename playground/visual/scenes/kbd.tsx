import { Kbd } from '@umstack/react'
import { each, row, Row, sizes, type Scene } from '../scene'

export default {
  own: ['web'],
  react: () => (
    <Row>
      {sizes.map(size => <Kbd key={size} size={size} keys={['command', 'shift']}>K</Kbd>)}
      <Kbd>Esc</Kbd>
    </Row>
  ),
  web: row(each(sizes, size => `<um-kbd size="${size}" keys="command,shift">K</um-kbd>`), '<um-kbd>Esc</um-kbd>'),
} satisfies Scene
