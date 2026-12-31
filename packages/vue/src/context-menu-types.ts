import type { ContextMenuOptions } from '@umstack/core'

export interface ContextMenuProps extends Omit<ContextMenuOptions, 'onAction' | 'onOpenChange'> {}
