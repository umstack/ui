import type { HTMLAttributes } from 'svelte/elements'
import type { BottomNavOptions } from '@umstack/core'

export interface BottomNavProps extends BottomNavOptions, Omit<HTMLAttributes<HTMLElement>, 'children' | 'onselect' | keyof BottomNavOptions> {}

export { default as BottomNav } from './BottomNav.svelte'
export type { BottomNavItem, BottomNavOptions, BottomNavPosition } from '@umstack/core'
