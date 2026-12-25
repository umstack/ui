import type { HTMLAttributes } from 'svelte/elements'
import type { CameraCaptureOptions, CameraCaptureVariant, Radius } from '@umstack/core'

type FieldOptions = Omit<CameraCaptureOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface CameraCaptureProps
  extends FieldOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'role' | keyof FieldOptions> {
  variant?: CameraCaptureVariant
  radius?: Radius
  name?: string
  onValueChange?: (value: string) => void
}

export { default as CameraCapture } from './CameraCapture.svelte'
export type { CameraCaptureLabels, CameraCapturePhase, CameraCaptureVariant, CameraFacingMode } from '@umstack/core'
