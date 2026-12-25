import { PhoneField } from '@umstack/react'
import { each, pair, Pair, sizes, type Scene } from '../scene'

const variants = ['flat', 'bordered', 'faded', 'underlined'] as const
const number = '+380671234567'

export default {
  react: () => (
    <Pair>
      {variants.map(variant => <PhoneField key={variant} label={variant} variant={variant} defaultValue={number} />)}
      {sizes.map(size => <PhoneField key={size} label={size} size={size} defaultValue={number} />)}
      <PhoneField label="No country" description="For the courier" required />
      <PhoneField label="Invalid" defaultValue={number} errorMessage="Another account uses this number" />
      <PhoneField label="Disabled" defaultValue={number} disabled />
    </Pair>
  ),
  web: pair(
    each(variants, variant => `<um-phone-field full-width label="${variant}" variant="${variant}" default-value="${number}"></um-phone-field>`),
    each(sizes, size => `<um-phone-field full-width label="${size}" size="${size}" default-value="${number}"></um-phone-field>`),
    '<um-phone-field full-width label="No country" description="For the courier" required></um-phone-field>',
    `<um-phone-field full-width label="Invalid" default-value="${number}" error-message="Another account uses this number"></um-phone-field>`,
    `<um-phone-field full-width label="Disabled" default-value="${number}" disabled></um-phone-field>`,
  ),
} satisfies Scene
