import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, NotificationCenterController } from '@umstack/core'
import type { NotificationCenterOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/popover'
import '@umstack/core/css/notification-center'

export type { NotificationCenterOptions, NotificationFilter, NotificationItem } from '@umstack/core'

export interface NotificationCenterProps extends NotificationCenterOptions {
  class?: string
  mix?: MixValue<HTMLDivElement>
}

export function NotificationCenter(handle: Handle<NotificationCenterProps>) {
  const contextI18n = useI18n(handle)
  const options = () => ({ ...handle.props, i18n: handle.props.i18n ?? contextI18n() })
  let controller: NotificationCenterController | undefined
  const bind = ref((node: HTMLDivElement, signal: AbortSignal) => {
    const current = controller = new NotificationCenterController(node, options)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })
  return () => {
    const { class: className, mix } = handle.props
    handle.queueTask(() => controller?.sync())
    return <div class={cls('notification-center', className)} mix={[bind, ...(Array.isArray(mix) ? mix : mix ? [mix] : [])]} />
  }
}
