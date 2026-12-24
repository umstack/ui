import type { TreeOptions } from '@umstack/core'

export interface TreeViewProps extends Omit<TreeOptions, 'onExpandedChange' | 'onSelectionChange' | 'onAction'> {
  label?: string
}
