import type { Snippet } from 'svelte'
import type { HTMLAttributes } from 'svelte/elements'
import type { ContextMenuOptions } from '@umstack/core'

export interface ContextMenuProps extends ContextMenuOptions, Omit<HTMLAttributes<HTMLDivElement>, keyof ContextMenuOptions | 'children'> {
  children?: Snippet
}

export { default as ContextMenu } from './ContextMenu.svelte'
export type { ContextMenuAction, ContextMenuItem, ContextMenuLabels, ContextMenuOptions } from '@umstack/core'
