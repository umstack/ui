import type { HTMLAttributes } from 'svelte/elements'
import type { NavigationProgressOptions } from '@umstack/core'

export interface NavigationProgressProps
  extends NavigationProgressOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color' | keyof NavigationProgressOptions> {}

export { default as NavigationProgress } from './NavigationProgress.svelte'
export type {
  NavigationApiLike,
  NavigationProgressOptions,
  NavigationProgressPosition,
  NavigationProgressSnapshot,
} from '@umstack/core'
