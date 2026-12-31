import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, ConnectionBarController } from '@umstack/core'
import type { ConnectionBarOptions } from '@umstack/core'
import '@umstack/core/css/connection-bar'

export type { ConnectionBarOptions, ConnectionStatus } from '@umstack/core'

export interface ConnectionBarProps extends ConnectionBarOptions {
  class?: string
  mix?: MixValue<HTMLDivElement>
}

export function ConnectionBar(handle: Handle<ConnectionBarProps>) {
  let controller: ConnectionBarController | undefined
  const bind = ref((node: HTMLDivElement, signal: AbortSignal) => {
    const current = controller = new ConnectionBarController(node, () => handle.props)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })
  return () => {
    const { class: className, mix } = handle.props
    handle.queueTask(() => controller?.sync())
    return <div class={cls('connection-bar', className)} hidden mix={[bind, ...(Array.isArray(mix) ? mix : mix ? [mix] : [])]} />
  }
}
