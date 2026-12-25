import type { Snippet } from 'svelte'
import type { HTMLAttributes } from 'svelte/elements'
import type { TreeItem, TreeOptions, TreeRow } from '@umstack/core'

export interface TreeViewProps
  extends Omit<TreeOptions, 'expandedKeys' | 'selectedKeys'>,
    Omit<HTMLAttributes<HTMLDivElement>, 'children' | keyof TreeOptions> {
  label?: string
  expandedKeys?: string[]
  selectedKeys?: string[]
  /** Replaces the label and description. Keep it free of controls: a tree item has no inner tab stops. */
  renderItem?: Snippet<[TreeItem, TreeRow]>
}

export { default as TreeView } from './TreeView.svelte'
export type { TreeItem, TreeRow } from '@umstack/core'
