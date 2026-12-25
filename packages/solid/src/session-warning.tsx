import { createEffect, onSettled, untrack } from 'solid-js'
import { SessionWarningController } from '@umstack/core'
import type { SessionWarningOptions } from '@umstack/core'
import '@umstack/core/css/alert-dialog'
import '@umstack/core/css/session-warning'

export type { SessionWarningOptions } from '@umstack/core'

export interface SessionWarningProps extends SessionWarningOptions {
  class?: string
  ref?: (el: HTMLDivElement) => void
}

export function SessionWarning(props: SessionWarningProps) {
  let root!: HTMLDivElement
  let controller: SessionWarningController | undefined
  onSettled(() => {
    const current = controller = new SessionWarningController(root, () => props)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.open, props.remainingSeconds, props.totalSeconds, props.extending, props.title, props.description, props.staySignedInLabel, props.signOutLabel, props.error, props.failedLabel, props.formatRemaining, props.formatAnnouncement, props.queue, props.disableAnimation],
    () => { untrack(() => controller?.sync()) },
  )
  return <div ref={node => { root = node; untrack(() => props.ref?.(node)) }} class={props.class} style={{ display: 'contents' }} />
}
