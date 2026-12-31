import type { Snippet } from 'svelte'
import type { HTMLAttributes } from 'svelte/elements'
import type { AppFrameOptions } from '@umstack/core'

export interface AppFrameProps extends AppFrameOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children' | keyof AppFrameOptions> {
  header?: Snippet
  sidebar?: Snippet
  aside?: Snippet
  bottomNav?: Snippet
  children?: Snippet
}

export { default as AppFrame } from './AppFrame.svelte'
export type { AppFrameLabels, AppFrameOptions } from '@umstack/core'
