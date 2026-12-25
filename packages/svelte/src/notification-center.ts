import type { NotificationCenterOptions } from '@umstack/core'

export interface NotificationCenterProps extends NotificationCenterOptions {
  class?: string
}

export { default as NotificationCenter } from './NotificationCenter.svelte'
export type { NotificationCenterOptions, NotificationFilter, NotificationItem } from '@umstack/core'
