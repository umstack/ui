import type { HTMLAttributes } from 'svelte/elements'
import type { ImageCompareOptions } from '@umstack/core'

export interface ImageCompareProps
  extends ImageCompareOptions, Omit<HTMLAttributes<HTMLElement>, 'children' | keyof ImageCompareOptions> {}

export { default as ImageCompare } from './ImageCompare.svelte'
export type { ImageCompareLabels, ImageCompareOrientation } from '@umstack/core'
