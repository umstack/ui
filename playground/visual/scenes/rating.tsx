import { Rating } from '@umstack/react'
import { Pair, pair, type Scene } from '../scene'

export default {
  react: () => (
    <Pair>
      <Rating name="stars" label="Star rating" max={5} defaultValue={4} allowClear required />
      <Rating name="nps" variant="number" label="Number rating" max={5} defaultValue={3} />
      <Rating name="locked" label="Disabled" max={5} defaultValue={2} disabled />
    </Pair>
  ),
  web: pair(
    '<um-rating name="stars" label="Star rating" max="5" default-value="4" allow-clear required></um-rating>',
    '<um-rating name="nps" variant="number" label="Number rating" max="5" default-value="3"></um-rating>',
    '<um-rating name="locked" label="Disabled" max="5" default-value="2" disabled></um-rating>',
  ),
} satisfies Scene
