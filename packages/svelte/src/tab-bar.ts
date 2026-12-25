import type { HTMLAttributes } from 'svelte/elements'
import type { TabBarOptions } from '@umstack/core'

export interface TabBarProps extends TabBarOptions, Omit<HTMLAttributes<HTMLElement>, 'children' | 'onselect' | keyof TabBarOptions> {}

export { default as TabBar } from './TabBar.svelte'
export { nextTabAfterClose, reorderTabBarItems } from '@umstack/core'
export type { TabBarItem, TabBarLabels, TabBarOptions, TabBarOverflowMode, TabBarReorderEvent } from '@umstack/core'
