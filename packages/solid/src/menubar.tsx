import { omit } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { MenubarController } from '@umstack/core'
import type { MenubarOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/menubar'

export type { MenubarItem, MenubarLabels, MenubarOptions } from '@umstack/core'

export interface MenubarProps extends MenubarOptions, Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof MenubarOptions | 'children' | 'ref'> {
  ref?: (element: HTMLDivElement) => void
}

export function Menubar(props: MenubarProps) {
  const rest = omit(props, 'items', 'label', 'labels', 'i18n', 'onAction', 'onOpenChange', 'class', 'ref')
  const view = useView(props, () => [props.items, props.label, props.labels], MenubarController)

  return (
    <div {...rest} {...view.attributes} ref={view.ref} class={['menubar', props.class]}>
      {view.children()}
    </div>
  )
}
