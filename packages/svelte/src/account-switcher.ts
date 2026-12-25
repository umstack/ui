import type { HTMLAttributes } from 'svelte/elements'
import type { AccountSwitcherOptions } from '@umstack/core'

export interface AccountSwitcherProps
  extends AccountSwitcherOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'onselect' | keyof AccountSwitcherOptions> {}

export { default as AccountSwitcher } from './AccountSwitcher.svelte'
export type { AccountSwitcherAction, AccountSwitcherItem, AccountSwitcherLabels, AccountSwitcherOptions } from '@umstack/core'
