import { Textarea } from '@umstack/react'
import { each, pair, Pair, type Scene } from '../scene'

const variants = ['flat', 'bordered', 'faded', 'underlined'] as const

export default {
  own: ['web'],
  react: () => (
    <Pair>
      {variants.map(variant => <Textarea key={variant} variant={variant} label={variant} defaultValue="Clear lessons." rows={2} />)}
      <Textarea label="Outside" labelPlacement="outside" placeholder="Your feedback" description="Include the lesson" rows={2} />
      <Textarea label="Invalid" defaultValue="?" errorMessage="Write a sentence" rows={2} />
      <Textarea label="Disabled" defaultValue="Clear lessons." rows={2} disabled />
    </Pair>
  ),
  web: pair(
    each(variants, variant => `<um-textarea variant="${variant}" label="${variant}" value="Clear lessons." rows="2"></um-textarea>`),
    '<um-textarea label="Outside" label-placement="outside" placeholder="Your feedback" description="Include the lesson" rows="2"></um-textarea>',
    '<um-textarea label="Invalid" value="?" error-message="Write a sentence" rows="2"></um-textarea>',
    '<um-textarea label="Disabled" value="Clear lessons." rows="2" disabled></um-textarea>',
  ),
} satisfies Scene
