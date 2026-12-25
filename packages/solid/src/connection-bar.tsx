import { createEffect, onSettled, untrack } from 'solid-js'
import { cls, ConnectionBarController } from '@umstack/core'
import type { ConnectionBarOptions } from '@umstack/core'
import '@umstack/core/css/connection-bar'

export type { ConnectionBarOptions, ConnectionStatus } from '@umstack/core'

export interface ConnectionBarProps extends ConnectionBarOptions {
  class?: string
  ref?: (el: HTMLDivElement) => void
}

export function ConnectionBar(props: ConnectionBarProps) {
  let root!: HTMLDivElement
  let controller: ConnectionBarController | undefined
  onSettled(() => {
    const current = controller = new ConnectionBarController(root, () => props)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.status, props.checkConnection, props.placement, props.offlineDelay, props.onlineDuration, props.offlineMessage, props.reconnectingMessage, props.onlineMessage, props.retryLabel, props.dismissLabel, props.disableAnimation, props.onRetry],
    () => { untrack(() => controller?.sync()) },
  )
  return <div ref={node => { root = node; untrack(() => props.ref?.(node)) }} class={cls('connection-bar', props.class)} hidden />
}
