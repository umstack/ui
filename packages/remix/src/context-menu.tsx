import type { Handle, MixValue, RemixNode } from '@remix-run/component'
import { cls, ContextMenuController } from '@umstack/core'
import type { ContextMenuOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/context-menu'

export type { ContextMenuAction, ContextMenuItem, ContextMenuLabels, ContextMenuOptions } from '@umstack/core'

export interface ContextMenuProps extends ContextMenuOptions {
  children?: RemixNode
  id?: string
  class?: string
  mix?: MixValue<HTMLDivElement>
}

export function ContextMenu(handle: Handle<ContextMenuProps>) {
  const render = useView(handle, ContextMenuController)

  return () => {
    const { id, children, class: className, mix } = handle.props
    const { attributes, bind } = render()
    return (
      <div id={id} class={cls('context-menu', className)} {...attributes} mix={[bind, mix]}>
        {children}
        <div class="dropdown context-menu-popup" popover="manual" />
      </div>
    )
  }
}
