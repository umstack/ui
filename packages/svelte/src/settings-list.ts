import type { HTMLAttributes } from 'svelte/elements'
import type { SettingsListOptions } from '@umstack/core'

export { default as SettingsList } from './SettingsList.svelte'
export type { SettingsListItem, SettingsListOptions } from '@umstack/core'

export interface SettingsListProps
  extends SettingsListOptions,
    Omit<HTMLAttributes<HTMLElement>, keyof SettingsListOptions | 'children'> {}
