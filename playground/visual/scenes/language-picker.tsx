import { LanguagePicker } from '@umstack/react'
import { each, pair, Pair, sizes, type Scene } from '../scene'

const variants = ['flat', 'bordered', 'faded', 'underlined'] as const

export default {
  react: () => (
    <Pair>
      {variants.map(variant => <LanguagePicker key={variant} label={variant} variant={variant} defaultValue="uk" />)}
      {sizes.map(size => <LanguagePicker key={size} label={size} size={size} defaultValue="en" />)}
      <LanguagePicker label="Empty" description="Preferred UI language" required />
      <LanguagePicker label="Invalid" defaultValue="uk" errorMessage="Language pack not installed." />
      <LanguagePicker label="Disabled" defaultValue="uk" disabled />
    </Pair>
  ),
  web: pair(
    each(variants, variant => `<um-language-picker full-width label="${variant}" variant="${variant}" default-value="uk"></um-language-picker>`),
    each(sizes, size => `<um-language-picker full-width label="${size}" size="${size}" default-value="en"></um-language-picker>`),
    '<um-language-picker full-width label="Empty" description="Preferred UI language" required></um-language-picker>',
    '<um-language-picker full-width label="Invalid" default-value="uk" error-message="Language pack not installed."></um-language-picker>',
    '<um-language-picker full-width label="Disabled" default-value="uk" disabled></um-language-picker>',
  ),
} satisfies Scene
