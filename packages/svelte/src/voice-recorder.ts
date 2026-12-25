import type { HTMLAttributes } from 'svelte/elements'
import type { Radius, VoiceRecorderOptions, VoiceRecorderVariant } from '@umstack/core'

type FieldOptions = Omit<VoiceRecorderOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface VoiceRecorderProps
  extends FieldOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'role' | keyof FieldOptions> {
  variant?: VoiceRecorderVariant
  radius?: Radius
  name?: string
  onValueChange?: (value: File | null) => void
}

export { default as VoiceRecorder } from './VoiceRecorder.svelte'
export { formatRecordingDuration } from '@umstack/core'
export type { VoiceRecorderEngine, VoiceRecorderFactory, VoiceRecorderLabels, VoiceRecorderPhase, VoiceRecorderVariant } from '@umstack/core'
