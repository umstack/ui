import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, ConnectionBarController } from '@umstack/core'
import type { ConnectionBarOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/connection-bar'

export type { ConnectionBarOptions, ConnectionStatus } from '@umstack/core'

export interface ConnectionBarProps extends ConnectionBarOptions {
  class?: string
  mix?: MixValue<HTMLDivElement>
}

export function ConnectionBar(handle: Handle<ConnectionBarProps>) {
  const contextI18n = useI18n(handle)
  const options = () => ({ ...handle.props, i18n: handle.props.i18n ?? contextI18n() })
  let controller: ConnectionBarController | undefined
  const bind = ref((node: HTMLDivElement, signal: AbortSignal) => {
    const current = controller = new ConnectionBarController(node, options)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })
  return () => {
    const { class: className, mix } = handle.props
    handle.queueTask(() => controller?.sync())
    return <div class={cls('connection-bar', className)} hidden mix={[bind, ...(Array.isArray(mix) ? mix : mix ? [mix] : [])]} />
  }
}
