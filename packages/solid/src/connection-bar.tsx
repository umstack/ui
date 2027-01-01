import { createEffect, merge, onSettled, untrack } from 'solid-js'
import { cls, ConnectionBarController } from '@umstack/core'
import type { ConnectionBarOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/connection-bar'

export type { ConnectionBarOptions, ConnectionStatus } from '@umstack/core'

export interface ConnectionBarProps extends ConnectionBarOptions {
  class?: string
  ref?: (el: HTMLDivElement) => void
}

export function ConnectionBar(props: ConnectionBarProps) {
  const contextI18n = useI18n()
  const options = merge(props, { get i18n() { return props.i18n ?? contextI18n() } })
  let root!: HTMLDivElement
  let controller: ConnectionBarController | undefined
  onSettled(() => {
    const current = controller = new ConnectionBarController(root, () => options)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.status, props.checkConnection, props.placement, props.offlineDelay, props.onlineDuration, props.offlineMessage, props.reconnectingMessage, props.onlineMessage, props.retryLabel, props.dismissLabel, props.disableAnimation, props.onRetry, options.i18n],
    () => { untrack(() => controller?.sync()) },
  )
  return <div ref={node => { root = node; untrack(() => props.ref?.(node)) }} class={cls('connection-bar', props.class)} hidden />
}
