import { Chip } from '@umstack/react'
import { col, Col, colors, each, row, Row, sizes, type Scene } from '../scene'

const variants = ['solid', 'bordered', 'light', 'flat', 'faded', 'shadow', 'dot'] as const

export default {
  own: ['web'],
  react: () => (
    <Col>
      {variants.map(variant => (
        <Row key={variant}>{colors.map(color => <Chip key={color} variant={variant} color={color}>{color}</Chip>)}</Row>
      ))}
      <Row>
        {sizes.map(size => <Chip key={size} size={size} onClose={() => {}}>{size}</Chip>)}
        <Chip radius="sm">Square</Chip>
        <Chip disabled>Disabled</Chip>
      </Row>
    </Col>
  ),
  web: col(
    each(variants, variant => row(each(colors, color => `<um-chip variant="${variant}" color="${color}">${color}</um-chip>`))),
    row(
      each(sizes, size => `<um-chip size="${size}" closeable>${size}</um-chip>`),
      '<um-chip radius="sm">Square</um-chip>',
      '<um-chip disabled>Disabled</um-chip>',
    ),
  ),
} satisfies Scene
