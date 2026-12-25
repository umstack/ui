import type { Snippet } from 'svelte'
import type { HTMLAttributes } from 'svelte/elements'
import type { ContainerVisibilityOptions } from '@umstack/core'

export interface ContainerVisibilityProps
  extends ContainerVisibilityOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children' | keyof ContainerVisibilityOptions> {
  children?: Snippet
}

export { default as ContainerVisibility } from './ContainerVisibility.svelte'
export type { ContainerBreakpoint, ContainerVisibilityMode, ContainerVisibilityOptions } from '@umstack/core'
