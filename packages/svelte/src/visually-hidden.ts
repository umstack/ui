import type { Snippet } from 'svelte'
import type { HTMLAttributes } from 'svelte/elements'
import type { VisuallyHiddenOptions } from '@umstack/core'

export interface VisuallyHiddenProps
  extends VisuallyHiddenOptions, Omit<HTMLAttributes<HTMLElement>, 'children' | keyof VisuallyHiddenOptions> {
  children?: Snippet
}

export { default as VisuallyHidden } from './VisuallyHidden.svelte'
export type { VisuallyHiddenElement, VisuallyHiddenOptions } from '@umstack/core'
