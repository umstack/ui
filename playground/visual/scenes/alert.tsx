import { Alert } from '@umstack/react'
import { col, Col, colors, each, pair, Pair, type Scene } from '../scene'

const variants = ['solid', 'bordered', 'flat', 'faded'] as const

export default {
  own: ['web'],
  react: () => (
    <Col>
      <Pair>{colors.map(color => <Alert key={color} variant="flat" color={color} title={color}>Check your connection.</Alert>)}</Pair>
      <Pair>{variants.map(variant => <Alert key={variant} variant={variant} color="primary" title={variant} dismissible>Draft saved.</Alert>)}</Pair>
    </Col>
  ),
  web: col(
    pair(each(colors, color => `<um-alert variant="flat" color="${color}" title="${color}">Check your connection.</um-alert>`)),
    pair(each(variants, variant => `<um-alert variant="${variant}" color="primary" title="${variant}" dismissible>Draft saved.</um-alert>`)),
  ),
} satisfies Scene
