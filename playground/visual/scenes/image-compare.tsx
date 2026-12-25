import { ImageCompare } from '@umstack/react'
import { Col, col, type Scene } from '../scene'

const props = {
  beforeSrc: '/media/room-before.svg',
  beforeAlt: 'Lecture hall before renovation',
  afterSrc: '/media/room-after.svg',
  afterAlt: 'Lecture hall after renovation',
}

export default {
  react: () => (
    <Col>
      <ImageCompare {...props} label="Horizontal comparison" defaultPosition={50} />
      <ImageCompare {...props} label="Vertical comparison" orientation="vertical" defaultPosition={40} />
    </Col>
  ),
  web: col(
    `<um-image-compare label="Horizontal comparison" before-src="${props.beforeSrc}" before-alt="${props.beforeAlt}" after-src="${props.afterSrc}" after-alt="${props.afterAlt}" default-position="50"></um-image-compare>`,
    `<um-image-compare label="Vertical comparison" orientation="vertical" before-src="${props.beforeSrc}" before-alt="${props.beforeAlt}" after-src="${props.afterSrc}" after-alt="${props.afterAlt}" default-position="40"></um-image-compare>`,
  ),
} satisfies Scene
