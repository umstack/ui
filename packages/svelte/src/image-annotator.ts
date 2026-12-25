import type { HTMLAttributes } from 'svelte/elements'
import type { ImageAnnotatorOptions, ImageAnnotatorVariant, Radius } from '@umstack/core'

type FieldOptions = Omit<ImageAnnotatorOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface ImageAnnotatorProps
  extends FieldOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'role' | keyof FieldOptions> {
  variant?: ImageAnnotatorVariant
  radius?: Radius
  name?: string
  onValueChange?: (value: string) => void
}

export { default as ImageAnnotator } from './ImageAnnotator.svelte'
export { formatImageAnnotations, parseImageAnnotations } from '@umstack/core'
export type { AnnotationColorSwatch, AnnotationTool, ImageAnnotationDocument, ImageAnnotationItem, ImageAnnotatorLabels, ImageAnnotatorVariant } from '@umstack/core'
