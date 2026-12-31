import type { MenubarOptions } from '@umstack/core'

export interface MenubarProps extends Omit<MenubarOptions, 'onAction' | 'onOpenChange'> {}
