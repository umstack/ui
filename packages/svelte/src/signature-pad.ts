import type { HTMLAttributes } from 'svelte/elements'
import type { Radius, SignaturePadOptions, SignaturePadVariant } from '@umstack/core'

type FieldOptions = Omit<SignaturePadOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface SignaturePadProps
  extends FieldOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'role' | keyof FieldOptions> {
  variant?: SignaturePadVariant
  radius?: Radius
  name?: string
  /** Receives the signature as an SVG document, or an empty string. */
  onValueChange?: (value: string) => void
}

export { default as SignaturePad } from './SignaturePad.svelte'
export { parseSignature, signatureToPng } from '@umstack/core'
export type { Signature, SignaturePadLabels, SignaturePadVariant, SignaturePngOptions } from '@umstack/core'
