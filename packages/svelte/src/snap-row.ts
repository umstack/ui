import type { Snippet } from 'svelte'
import type { HTMLAttributes } from 'svelte/elements'
import type { SnapRowOptions } from '@umstack/core'

export interface SnapRowProps
  extends SnapRowOptions, Omit<HTMLAttributes<HTMLElement>, 'children' | keyof SnapRowOptions> {
  children?: Snippet
}

export { default as SnapRow } from './SnapRow.svelte'
export type { SnapRowAlign, SnapRowLabels, SnapRowOptions } from '@umstack/core'
