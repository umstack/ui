import type { Snippet } from 'svelte'
import type { HTMLAttributes } from 'svelte/elements'
import type { AutoHideHeaderOptions } from '@umstack/core'

export interface AutoHideHeaderProps
  extends AutoHideHeaderOptions, Omit<HTMLAttributes<HTMLElement>, 'children' | keyof AutoHideHeaderOptions> {
  children?: Snippet
}

export { default as AutoHideHeader } from './AutoHideHeader.svelte'
export type { AutoHideHeaderOptions, AutoHideScrollTarget } from '@umstack/core'
