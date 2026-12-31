import type { HTMLAttributes } from 'svelte/elements'
import type { MenubarOptions } from '@umstack/core'

export interface MenubarProps extends MenubarOptions, Omit<HTMLAttributes<HTMLDivElement>, keyof MenubarOptions | 'children'> {}

export { default as Menubar } from './Menubar.svelte'
export type { MenubarItem, MenubarLabels, MenubarOptions } from '@umstack/core'
