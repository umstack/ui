import { DatePicker } from '@umstack/react'
import { each, pair, Pair, type Scene } from '../scene'

const variants = ['flat', 'bordered', 'faded', 'underlined'] as const

export default {
  own: ['web'],
  react: () => (
    <Pair>
      {variants.map(variant => <DatePicker key={variant} variant={variant} label={variant} defaultValue="2026-09-23" fullWidth />)}
      <DatePicker label="Invalid" errorMessage="Choose a date" fullWidth />
      <DatePicker label="Disabled" defaultValue="2026-09-23" disabled fullWidth />
    </Pair>
  ),
  web: pair(
    each(variants, variant => `<um-date-picker variant="${variant}" label="${variant}" value="2026-09-23" locale="en-US" full-width></um-date-picker>`),
    '<um-date-picker label="Invalid" error-message="Choose a date" locale="en-US" full-width></um-date-picker>',
    '<um-date-picker label="Disabled" value="2026-09-23" locale="en-US" disabled full-width></um-date-picker>',
  ),
} satisfies Scene
