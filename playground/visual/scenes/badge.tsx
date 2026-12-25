import { Badge, Button } from '@umstack/react'
import { col, Col, colors, each, row, Row, sizes, type Scene } from '../scene'

const variants = ['solid', 'flat', 'faded', 'shadow'] as const
const placements = ['top-right', 'top-left', 'bottom-right', 'bottom-left'] as const

export default {
  react: () => (
    <Col>
      <Row>{colors.map(color => <Badge key={color} content="5" color={color}><Button>{color}</Button></Badge>)}</Row>
      <Row>{variants.map(variant => <Badge key={variant} content="5" color="primary" variant={variant}><Button>{variant}</Button></Badge>)}</Row>
      <Row>{placements.map(placement => <Badge key={placement} content="5" color="danger" placement={placement}><Button>{placement}</Button></Badge>)}</Row>
      <Row>
        {sizes.map(size => <Badge key={size} content="9" size={size} color="danger" showOutline><Button>{size}</Button></Badge>)}
        <Badge dot color="success"><Button>dot</Button></Badge>
      </Row>
    </Col>
  ),
  web: col(
    row(each(colors, color => `<um-badge content="5" color="${color}"><um-button>${color}</um-button></um-badge>`)),
    row(each(variants, variant => `<um-badge content="5" color="primary" variant="${variant}"><um-button>${variant}</um-button></um-badge>`)),
    row(each(placements, placement => `<um-badge content="5" color="danger" placement="${placement}"><um-button>${placement}</um-button></um-badge>`)),
    row(
      each(sizes, size => `<um-badge content="9" size="${size}" color="danger" show-outline><um-button>${size}</um-button></um-badge>`),
      '<um-badge dot color="success"><um-button>dot</um-button></um-badge>',
    ),
  ),
} satisfies Scene
