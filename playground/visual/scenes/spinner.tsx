import { Spinner } from '@umstack/react'
import { col, Col, colors, each, row, Row, sizes, type Scene } from '../scene'

const variants = ['default', 'gradient', 'spinner', 'simple', 'wave', 'dots'] as const

export default {
  own: ['web'],
  react: () => (
    <Col>
      <Row>{variants.map(variant => <Spinner key={variant} variant={variant} label={variant} />)}</Row>
      <Row>{colors.map(color => <Spinner key={color} color={color} />)}</Row>
      <Row>{sizes.map(size => <Spinner key={size} size={size} />)}</Row>
    </Col>
  ),
  web: col(
    row(each(variants, variant => `<um-spinner variant="${variant}" label="${variant}"></um-spinner>`)),
    row(each(colors, color => `<um-spinner color="${color}"></um-spinner>`)),
    row(each(sizes, size => `<um-spinner size="${size}"></um-spinner>`)),
  ),
} satisfies Scene
