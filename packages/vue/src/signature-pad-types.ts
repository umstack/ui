import type { Radius, SignaturePadOptions, SignaturePadVariant } from '@umstack/core'

export interface SignaturePadProps extends SignaturePadOptions {
  variant?: SignaturePadVariant
  radius?: Radius
  name?: string
}
