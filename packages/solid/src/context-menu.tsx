import { omit } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { ContextMenuController } from '@umstack/core'
import type { ContextMenuOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/context-menu'

export type { ContextMenuAction, ContextMenuItem, ContextMenuLabels, ContextMenuOptions } from '@umstack/core'

export interface ContextMenuProps extends ContextMenuOptions, Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof ContextMenuOptions | 'children' | 'ref'> {
  children?: JSX.Element
  ref?: (element: HTMLDivElement) => void
}

export function ContextMenu(props: ContextMenuProps) {
  const rest = omit(props,
    'items', 'label', 'disabled', 'labels', 'i18n', 'onAction', 'onOpenChange', 'children', 'class', 'ref')
  const view = useView(
    props,
    () => [
      props.items, props.label, props.disabled, props.labels,
    ],
    ContextMenuController,
  )

  return (
    <div {...view.attributes} {...rest} ref={view.ref} class={['context-menu', props.class]}>
      {props.children}
      <div class="dropdown context-menu-popup" popover="manual" />
    </div>
  )
}
