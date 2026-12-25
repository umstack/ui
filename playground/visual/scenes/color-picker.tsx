import { ColorPicker } from '@umstack/react'
import { each, pair, Pair, sizes, type Scene } from '../scene'

const variants = ['flat', 'bordered', 'faded', 'underlined'] as const
const swatches = [{ value: '#006fee', label: 'Blue' }, { value: '#17c964', label: 'Green' }, { value: '#f31260', label: 'Red' }]

export default {
  react: () => (
    <Pair>
      {variants.map(variant => <ColorPicker key={variant} label={variant} variant={variant} defaultValue="#006fee" />)}
      {sizes.map(size => <ColorPicker key={size} label={size} size={size} defaultValue="#17c964" />)}
      <ColorPicker label="Empty" description="Used on the course card" required />
      <ColorPicker label="Opacity and swatches" alpha defaultValue="#006fee80" swatches={swatches} />
      <ColorPicker label="Swatches" defaultValue="#17c964" swatches={swatches} />
      <ColorPicker label="Invalid" defaultValue="#f31260" errorMessage="Choose a darker color" />
      <ColorPicker label="Disabled" defaultValue="#006fee" disabled />
    </Pair>
  ),
  web: pair(
    each(variants, variant => `<um-color-picker full-width label="${variant}" variant="${variant}" default-value="#006fee"></um-color-picker>`),
    each(sizes, size => `<um-color-picker full-width label="${size}" size="${size}" default-value="#17c964"></um-color-picker>`),
    '<um-color-picker full-width label="Empty" description="Used on the course card" required></um-color-picker>',
    `<um-color-picker full-width label="Opacity and swatches" alpha default-value="#006fee80" swatches='${JSON.stringify(swatches)}'></um-color-picker>`,
    `<um-color-picker full-width label="Swatches" default-value="#17c964" swatches='${JSON.stringify(swatches)}'></um-color-picker>`,
    '<um-color-picker full-width label="Invalid" default-value="#f31260" error-message="Choose a darker color"></um-color-picker>',
    '<um-color-picker full-width label="Disabled" default-value="#006fee" disabled></um-color-picker>',
  ),
} satisfies Scene
