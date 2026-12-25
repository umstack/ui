import { ImageGallery } from '@umstack/react'
import { Col, col, type Scene } from '../scene'

const items = [
  { src: '/media/campus-hall.svg', alt: 'Main university hall', caption: 'Main building' },
  { src: '/media/campus-library.svg', alt: 'Library reading room', caption: 'Reading room' },
  { src: '/media/campus-park.svg', alt: 'Campus autumn park', caption: 'Autumn park' },
]

const jsonItems = JSON.stringify(items).replaceAll("'", '&#39;')

export default {
  react: () => (
    <Col>
      <ImageGallery label="Campus photos" columns={3} items={items} />
      <ImageGallery label="Empty gallery" items={[]} />
    </Col>
  ),
  web: col(
    `<um-image-gallery label="Campus photos" columns="3" items='${jsonItems}'></um-image-gallery>`,
    `<um-image-gallery label="Empty gallery" items='[]'></um-image-gallery>`,
  ),
} satisfies Scene
