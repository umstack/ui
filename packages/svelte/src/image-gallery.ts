import type { HTMLAttributes } from 'svelte/elements'
import type { ImageGalleryOptions } from '@umstack/core'

export interface ImageGalleryProps
  extends ImageGalleryOptions, Omit<HTMLAttributes<HTMLElement>, 'children' | keyof ImageGalleryOptions> {}

export { default as ImageGallery } from './ImageGallery.svelte'
export type { ImageGalleryItem, ImageGalleryLabels } from '@umstack/core'
