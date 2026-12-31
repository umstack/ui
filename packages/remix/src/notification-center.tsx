import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, NotificationCenterController } from '@umstack/core'
import type { NotificationCenterOptions } from '@umstack/core'
import '@umstack/core/css/popover'
import '@umstack/core/css/notification-center'

export type { NotificationCenterOptions, NotificationFilter, NotificationItem } from '@umstack/core'

export interface NotificationCenterProps extends NotificationCenterOptions {
  class?: string
  mix?: MixValue<HTMLDivElement>
}

export function NotificationCenter(handle: Handle<NotificationCenterProps>) {
  let controller: NotificationCenterController | undefined
  const bind = ref((node: HTMLDivElement, signal: AbortSignal) => {
    const current = controller = new NotificationCenterController(node, () => handle.props)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })
  return () => {
    const { class: className, mix } = handle.props
    handle.queueTask(() => controller?.sync())
    return <div class={cls('notification-center', className)} mix={[bind, ...(Array.isArray(mix) ? mix : mix ? [mix] : [])]} />
  }
}
