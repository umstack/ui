import { VoiceRecorder } from '@umstack/react'
import { each, pair, Pair, type Scene } from '../scene'

const variants = ['flat', 'bordered', 'faded'] as const

export default {
  react: () => (
    <Pair>
      {variants.map(variant => <VoiceRecorder key={variant} label={variant} variant={variant} maxDuration={120} />)}
      <VoiceRecorder label="Required" description="Record or upload an audio clip" required />
      <VoiceRecorder label="Invalid" errorMessage="Voice note is required" />
      <VoiceRecorder label="Read-only" readOnly />
      <VoiceRecorder label="Disabled" disabled />
    </Pair>
  ),
  web: pair(
    each(variants, variant => `<um-voice-recorder label="${variant}" variant="${variant}" max-duration="120"></um-voice-recorder>`),
    '<um-voice-recorder label="Required" description="Record or upload an audio clip" required></um-voice-recorder>',
    '<um-voice-recorder label="Invalid" error-message="Voice note is required"></um-voice-recorder>',
    '<um-voice-recorder label="Read-only" readonly></um-voice-recorder>',
    '<um-voice-recorder label="Disabled" disabled></um-voice-recorder>',
  ),
} satisfies Scene
