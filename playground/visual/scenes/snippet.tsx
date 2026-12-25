import { Snippet } from '@umstack/react'
import { col, Col, colors, each, row, Row, sizes, type Scene } from '../scene'

const variants = ['flat', 'solid', 'bordered', 'shadow'] as const

export default {
  own: ['web'],
  react: () => (
    <Col>
      <Row>{variants.map(variant => <Snippet key={variant} variant={variant} color="primary">{variant}</Snippet>)}</Row>
      <Row>{colors.map(color => <Snippet key={color} color={color}>{color}</Snippet>)}</Row>
      <Row>{sizes.map(size => <Snippet key={size} size={size} hideCopyButton>pnpm test</Snippet>)}</Row>
    </Col>
  ),
  web: col(
    row(each(variants, variant => `<um-snippet variant="${variant}" color="primary">${variant}</um-snippet>`)),
    row(each(colors, color => `<um-snippet color="${color}">${color}</um-snippet>`)),
    row(each(sizes, size => `<um-snippet size="${size}" hide-copy-button>pnpm test</um-snippet>`)),
  ),
} satisfies Scene
