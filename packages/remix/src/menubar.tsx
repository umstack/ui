import type { Handle, MixValue } from '@remix-run/component'
import { cls, MenubarController } from '@umstack/core'
import type { MenubarOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/menubar'

export type { MenubarItem, MenubarLabels, MenubarOptions } from '@umstack/core'

export interface MenubarProps extends MenubarOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLDivElement>
}

export function Menubar(handle: Handle<MenubarProps>) {
  const render = useView(handle, MenubarController)

  return () => {
    const { id, class: className, mix } = handle.props
    const { attributes, content, bind } = render()
    return <div id={id} class={cls('menubar', className)} {...attributes} mix={[bind, mix]}>{content}</div>
  }
}
