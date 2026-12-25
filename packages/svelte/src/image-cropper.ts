import type { HTMLAttributes } from 'svelte/elements'
import type { ImageCropperOptions, ImageCropperVariant, Radius } from '@umstack/core'

type FieldOptions = Omit<ImageCropperOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface ImageCropperProps
  extends FieldOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'role' | keyof FieldOptions> {
  variant?: ImageCropperVariant
  radius?: Radius
  name?: string
  onValueChange?: (value: string) => void
}

export { default as ImageCropper } from './ImageCropper.svelte'
export { clampCrop, cropImageToBlob, formatImageCropValue, parseImageCropValue } from '@umstack/core'
export type { ImageCropperLabels, ImageCropperVariant, ImageCropValue, ImageRotation } from '@umstack/core'
