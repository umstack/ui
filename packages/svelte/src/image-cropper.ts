import type { HTMLAttributes } from 'svelte/elements'
import type { ImageCropValue, ImageCropperOptions, ImageCropperVariant, Radius } from '@umstack/core'

type FieldOptions = Omit<ImageCropperOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface ImageCropperProps
  extends FieldOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'role' | keyof FieldOptions> {
  variant?: ImageCropperVariant
  radius?: Radius
  name?: string
  onValueChange?: (value: ImageCropValue | null) => void
}

export { default as ImageCropper } from './ImageCropper.svelte'
export { clampCrop, cropImageToFile, cropPixels, normalizeImageCrop } from '@umstack/core'
export type { ImageCropperLabels, ImageCropperVariant, ImageCropValue, ImageRotation, MediaExportOptions, MediaExportResult } from '@umstack/core'
