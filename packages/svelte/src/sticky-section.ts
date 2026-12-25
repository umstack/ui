import type { Snippet } from 'svelte'
import type { HTMLAttributes } from 'svelte/elements'
import type { StickySectionOptions } from '@umstack/core'

export interface StickySectionProps
  extends StickySectionOptions, Omit<HTMLAttributes<HTMLElement>, 'children' | keyof StickySectionOptions> {
  header?: Snippet
  footer?: Snippet
  children?: Snippet
}

export { default as StickySection } from './StickySection.svelte'
export type { StickySectionOptions } from '@umstack/core'
