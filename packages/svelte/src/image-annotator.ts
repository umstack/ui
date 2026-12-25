import type { HTMLAttributes } from 'svelte/elements'
import type { ImageAnnotationDocument, ImageAnnotatorOptions, ImageAnnotatorVariant, Radius } from '@umstack/core'

type FieldOptions = Omit<ImageAnnotatorOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface ImageAnnotatorProps
  extends FieldOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'role' | keyof FieldOptions> {
  variant?: ImageAnnotatorVariant
  radius?: Radius
  name?: string
  onValueChange?: (value: ImageAnnotationDocument | null) => void
}

export { default as ImageAnnotator } from './ImageAnnotator.svelte'
export { annotationsToFile, normalizeImageAnnotations } from '@umstack/core'
export type { AnnotationColorSwatch, AnnotationTool, ImageAnnotationDocument, ImageAnnotationItem, ImageAnnotatorLabels, ImageAnnotatorVariant } from '@umstack/core'
