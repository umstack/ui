import type { HTMLAttributes, ReactNode, Ref } from 'react'
import { cls, ContextMenuController } from '@umstack/core'
import type { ContextMenuOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/context-menu'

export type { ContextMenuAction, ContextMenuItem, ContextMenuLabels, ContextMenuOptions } from '@umstack/core'

export interface ContextMenuProps extends ContextMenuOptions, Omit<HTMLAttributes<HTMLDivElement>, keyof ContextMenuOptions | 'children' | 'dangerouslySetInnerHTML'> {
  children?: ReactNode
  ref?: Ref<HTMLDivElement>
}

export function ContextMenu(props: ContextMenuProps) {
  const {
    items, label, disabled, labels, i18n, onAction, onOpenChange,
    children, className, ref, ...rest
  } = props
  const view = useView(props, ref, ContextMenuController)

  return (
    <div {...view} {...rest} ref={view.ref} className={cls('context-menu', className)}>
      {children}
      <div className="dropdown context-menu-popup" popover="manual" />
    </div>
  )
}
