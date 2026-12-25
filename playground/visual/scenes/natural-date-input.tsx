import { NaturalDateInput } from '@umstack/react'
import { each, pair, Pair, sizes, type Scene } from '../scene'

const variants = ['flat', 'bordered', 'faded', 'underlined'] as const

export default {
  react: () => (
    <Pair>
      {variants.map(variant => (
        <NaturalDateInput
          key={variant}
          label={variant}
          variant={variant}
          locale="uk-UA"
          referenceDate="2026-12-25"
          defaultValue="2026-12-26"
        />
      ))}
      {sizes.map(size => (
        <NaturalDateInput
          key={size}
          label={size}
          size={size}
          locale="en-US"
          referenceDate="2026-12-25"
          defaultValue="2026-01-15"
          clearable
        />
      ))}
      <NaturalDateInput
        label="Required"
        description='Try "завтра", "вчора", "15 січня", or "tomorrow".'
        locale="uk-UA"
        referenceDate="2026-12-25"
        placeholder="завтра, 15 січня…"
        required
      />
      <NaturalDateInput
        label="Invalid"
        locale="en-US"
        referenceDate="2026-12-25"
        defaultValue="2026-12-26"
        errorMessage="Choose a working day"
      />
      <NaturalDateInput
        label="Disabled"
        locale="uk-UA"
        referenceDate="2026-12-25"
        defaultValue="2026-12-26"
        disabled
      />
    </Pair>
  ),
  web: pair(
    each(variants, variant =>
      `<um-natural-date-input label="${variant}" variant="${variant}" locale="uk-UA" reference-date="2026-12-25" default-value="2026-12-26"></um-natural-date-input>`),
    each(sizes, size =>
      `<um-natural-date-input label="${size}" size="${size}" locale="en-US" reference-date="2026-12-25" default-value="2026-01-15" clearable></um-natural-date-input>`),
    '<um-natural-date-input label="Required" description="Try завтра, вчора, 15 січня, or tomorrow." locale="uk-UA" reference-date="2026-12-25" placeholder="завтра, 15 січня…" required></um-natural-date-input>',
    '<um-natural-date-input label="Invalid" locale="en-US" reference-date="2026-12-25" default-value="2026-12-26" error-message="Choose a working day"></um-natural-date-input>',
    '<um-natural-date-input label="Disabled" locale="uk-UA" reference-date="2026-12-25" default-value="2026-12-26" disabled></um-natural-date-input>',
  ),
} satisfies Scene
