import { EmojiPicker } from '@umstack/react'
import { pair, Pair, type Scene } from '../scene'

export default {
  react: () => (
    <Pair>
      <EmojiPicker label="Field" defaultValue="🚀" clearable />
      <EmojiPicker label="Inline panel" inline defaultValue="🇺🇦" />
      <EmojiPicker label="Disabled" defaultValue="🎉" disabled />
    </Pair>
  ),
  web: pair(
    '<um-emoji-picker full-width label="Field" default-value="🚀" clearable></um-emoji-picker>',
    '<um-emoji-picker label="Inline panel" inline default-value="🇺🇦"></um-emoji-picker>',
    '<um-emoji-picker full-width label="Disabled" default-value="🎉" disabled></um-emoji-picker>',
  ),
} satisfies Scene
