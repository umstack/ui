import type { AccessibilityProps, InputMaskValue, MaskedInputOptions } from '@umstack/core'

export interface MaskedInputProps extends AccessibilityProps, MaskedInputOptions {
  /** Receives the raw value, then the shown text and whether every slot is filled. */
  onValueChange?: (value: string, details: InputMaskValue) => void
  class?: string
}

export { default as MaskedInput } from './MaskedInput.svelte'
export type { InputMaskDefinition, InputMaskPreset, InputMaskSlot, InputMaskSource, InputMaskValue } from '@umstack/core'
