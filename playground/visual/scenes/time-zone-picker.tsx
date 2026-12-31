import { TimeZonePicker } from '@umstack/react'
import { each, pair, Pair, sizes, type Scene } from '../scene'

const variants = ['flat', 'bordered', 'faded', 'underlined'] as const
const fixedNow = Date.UTC(2026, 0, 15, 12, 0)

export default {
  react: () => (
    <Pair>
      {variants.map(variant => <TimeZonePicker key={variant} label={variant} variant={variant} defaultValue="Europe/Kyiv" now={fixedNow} hour12={false} />)}
      {sizes.map(size => <TimeZonePicker key={size} label={size} size={size} defaultValue="UTC" now={fixedNow} hour12={false} />)}
      <TimeZonePicker label="Empty" description="Used for class schedules" now={fixedNow} required />
      <TimeZonePicker label="Invalid" defaultValue="Europe/Kyiv" now={fixedNow} hour12={false} errorMessage="Choose an active zone." />
      <TimeZonePicker label="Disabled" defaultValue="Europe/Kyiv" now={fixedNow} hour12={false} disabled />
    </Pair>
  ),
  web: pair(
    each(variants, variant => `<um-time-zone-picker full-width label="${variant}" variant="${variant}" default-value="Europe/Kyiv" now="${fixedNow}" hour12="false"></um-time-zone-picker>`),
    each(sizes, size => `<um-time-zone-picker full-width label="${size}" size="${size}" default-value="UTC" now="${fixedNow}" hour12="false"></um-time-zone-picker>`),
    `<um-time-zone-picker full-width label="Empty" description="Used for class schedules" now="${fixedNow}" required></um-time-zone-picker>`,
    `<um-time-zone-picker full-width label="Invalid" default-value="Europe/Kyiv" now="${fixedNow}" hour12="false" error-message="Choose an active zone."></um-time-zone-picker>`,
    `<um-time-zone-picker full-width label="Disabled" default-value="Europe/Kyiv" now="${fixedNow}" hour12="false" disabled></um-time-zone-picker>`,
  ),
} satisfies Scene
