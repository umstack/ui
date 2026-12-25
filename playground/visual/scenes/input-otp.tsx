import { InputOTP } from '@umstack/react'
import { col, Col, each, sizes, type Scene } from '../scene'

export default {
  react: () => (
    <Col>
      {sizes.map(size => <InputOTP key={size} size={size} length={6} defaultValue="123" />)}
      <InputOTP length={4} defaultValue="1234" color="primary" />
      <InputOTP length={4} defaultValue="12" disabled />
    </Col>
  ),
  web: col(
    each(sizes, size => `<um-input-otp size="${size}" length="6" value="123"></um-input-otp>`),
    '<um-input-otp length="4" value="1234" color="primary"></um-input-otp>',
    '<um-input-otp length="4" value="12" disabled></um-input-otp>',
  ),
} satisfies Scene
