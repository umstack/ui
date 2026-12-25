import { DateInput } from '@umstack/react'
import { each, pair, Pair, type Scene } from '../scene'

const variants = ['flat', 'bordered', 'faded', 'underlined'] as const

export default {
  react: () => (
    <Pair>
      {variants.map(variant => <DateInput key={variant} variant={variant} label={variant} defaultValue="2026-09-23" locale="en-US" fullWidth />)}
      <DateInput label="Empty" locale="uk-UA" description="Day, month, year" fullWidth />
      <DateInput label="Invalid" locale="en-US" errorMessage="Enter a date" fullWidth />
      <DateInput label="With time" locale="en-US" defaultValue="2026-09-23T09:30" granularity="minute" clearable fullWidth />
      <DateInput label="Disabled" locale="en-US" defaultValue="2026-09-23" disabled fullWidth />
    </Pair>
  ),
  web: pair(
    each(variants, variant => `<um-date-input variant="${variant}" label="${variant}" default-value="2026-09-23" locale="en-US" full-width></um-date-input>`),
    '<um-date-input label="Empty" locale="uk-UA" description="Day, month, year" full-width></um-date-input>',
    '<um-date-input label="Invalid" locale="en-US" error-message="Enter a date" full-width></um-date-input>',
    '<um-date-input label="With time" locale="en-US" default-value="2026-09-23T09:30" granularity="minute" clearable full-width></um-date-input>',
    '<um-date-input label="Disabled" locale="en-US" default-value="2026-09-23" disabled full-width></um-date-input>',
  ),
} satisfies Scene
