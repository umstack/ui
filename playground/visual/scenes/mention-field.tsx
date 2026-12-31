import { MentionField } from '@umstack/react'
import { each, pair, Pair, type Scene } from '../scene'

const variants = ['flat', 'bordered', 'faded', 'underlined'] as const
const people = [
  { value: 'olena', label: 'Olena Koval', handle: 'olena.koval', description: 'Dean' },
  { value: 'taras', label: 'Taras Melnyk', handle: 'taras', description: 'Reviewer' },
]

export default {
  react: () => (
    <Pair>
      {variants.map(variant => (
        <MentionField key={variant} label={variant} variant={variant} items={people} defaultValue="Review with @olena.koval" />
      ))}
      <MentionField label="Required" items={people} description="Type @ to mention someone." required />
      <MentionField label="Invalid" items={people} defaultValue="Draft" errorMessage="Mention at least one reviewer." />
      <MentionField label="Disabled" items={people} defaultValue="Approved by @taras" disabled />
    </Pair>
  ),
  web: pair(
    each(variants, variant => `<um-mention-field full-width label="${variant}" variant="${variant}" default-value="Review with @olena.koval"></um-mention-field>`),
    '<um-mention-field full-width label="Required" description="Type @ to mention someone." required></um-mention-field>',
    '<um-mention-field full-width label="Invalid" default-value="Draft" error-message="Mention at least one reviewer."></um-mention-field>',
    '<um-mention-field full-width label="Disabled" default-value="Approved by @taras" disabled></um-mention-field>',
  ),
} satisfies Scene
