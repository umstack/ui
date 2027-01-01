import { createEffect, merge, onSettled, untrack } from 'solid-js'
import { cls, NotificationCenterController } from '@umstack/core'
import type { NotificationCenterOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/popover'
import '@umstack/core/css/notification-center'

export type { NotificationCenterOptions, NotificationFilter, NotificationItem } from '@umstack/core'

export interface NotificationCenterProps extends NotificationCenterOptions {
  class?: string
  ref?: (el: HTMLDivElement) => void
}

export function NotificationCenter(props: NotificationCenterProps) {
  const contextI18n = useI18n()
  const options = merge(props, { get i18n() { return props.i18n ?? contextI18n() } })
  let root!: HTMLDivElement
  let controller: NotificationCenterController | undefined
  onSettled(() => {
    const current = controller = new NotificationCenterController(root, () => options)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.items, props.open, props.placement, props.triggerLabel, props.title, props.allLabel, props.unreadLabel, props.formatUnread, props.formatNew, props.markAllReadLabel, props.markReadLabel, props.markUnreadLabel, props.dismissLabel, props.emptyLabel, props.emptyUnreadLabel, props.markedAllAnnouncement, props.dismissible, props.disableAnimation, props.onDismiss, options.i18n],
    () => { untrack(() => controller?.sync()) },
  )
  return <div ref={node => { root = node; untrack(() => props.ref?.(node)) }} class={cls('notification-center', props.class)} />
}
