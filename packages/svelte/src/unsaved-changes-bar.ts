import type { UnsavedChangesBarOptions } from '@umstack/core'

export interface UnsavedChangesBarProps extends UnsavedChangesBarOptions {
  class?: string
}

export { default as UnsavedChangesBar } from './UnsavedChangesBar.svelte'
export type { UnsavedChangesBarOptions } from '@umstack/core'
