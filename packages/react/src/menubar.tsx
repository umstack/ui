import type { HTMLAttributes, Ref } from 'react'
import { cls, MenubarController } from '@umstack/core'
import type { MenubarOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/menubar'

export type { MenubarItem, MenubarLabels, MenubarOptions } from '@umstack/core'

export interface MenubarProps extends MenubarOptions, Omit<HTMLAttributes<HTMLDivElement>, keyof MenubarOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLDivElement>
}

export function Menubar(props: MenubarProps) {
  const { items, label, labels, i18n, onAction, onOpenChange, className, ref, ...rest } = props
  const view = useView(props, ref, MenubarController)

  return <div {...rest} {...view} className={cls('menubar', className)} />
}
