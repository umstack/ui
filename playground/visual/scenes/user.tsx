import { User } from '@umstack/react'
import { row, Row, type Scene } from '../scene'

export default {
  own: ['web'],
  react: () => (
    <Row>
      <User name="Ada Lovelace" description="Mathematician" avatarProps={{ color: 'primary' }} />
      <User name="Grace Hopper" avatarProps={{ src: '/avatar-demo.svg', alt: '' }} />
    </Row>
  ),
  web: row(
    '<um-user name="Ada Lovelace" description="Mathematician" avatar-color="primary"></um-user>',
    '<um-user name="Grace Hopper" avatar-src="/avatar-demo.svg" avatar-alt=""></um-user>',
  ),
} satisfies Scene
