import { Button } from '@umstack/react'
import { col, Col, colors, each, row, Row, sizes, type Scene } from '../scene'

const variants = ['solid', 'bordered', 'light', 'flat', 'faded', 'shadow', 'ghost'] as const

export default {
  react: () => (
    <Col>
      {variants.map(variant => (
        <Row key={variant}>{colors.map(color => <Button key={color} variant={variant} color={color}>{color}</Button>)}</Row>
      ))}
      <Row>
        {sizes.map(size => <Button key={size} size={size} color="primary">{size}</Button>)}
        <Button iconOnly aria-label="Add">+</Button>
        <Button color="primary" loading>Saving</Button>
        <Button color="primary" disabled>Disabled</Button>
        <Button href="#link" radius="full">Link</Button>
      </Row>
    </Col>
  ),
  web: col(
    each(variants, variant => row(each(colors, color => `<um-button variant="${variant}" color="${color}">${color}</um-button>`))),
    row(
      each(sizes, size => `<um-button size="${size}" color="primary">${size}</um-button>`),
      '<um-button icon-only aria-label="Add">+</um-button>',
      '<um-button color="primary" loading>Saving</um-button>',
      '<um-button color="primary" disabled>Disabled</um-button>',
      '<um-button href="#link" radius="full">Link</um-button>',
    ),
  ),
} satisfies Scene
