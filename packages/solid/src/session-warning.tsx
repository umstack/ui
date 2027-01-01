import { createEffect, merge, onSettled, untrack } from 'solid-js'
import { SessionWarningController } from '@umstack/core'
import type { SessionWarningOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/alert-dialog'
import '@umstack/core/css/session-warning'

export type { SessionWarningOptions } from '@umstack/core'

export interface SessionWarningProps extends SessionWarningOptions {
  class?: string
  ref?: (el: HTMLDivElement) => void
}

export function SessionWarning(props: SessionWarningProps) {
  const contextI18n = useI18n()
  const options = merge(props, { get i18n() { return props.i18n ?? contextI18n() } })
  let root!: HTMLDivElement
  let controller: SessionWarningController | undefined
  onSettled(() => {
    const current = controller = new SessionWarningController(root, () => options)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.open, props.remainingSeconds, props.totalSeconds, props.extending, props.title, props.description, props.staySignedInLabel, props.signOutLabel, props.error, props.failedLabel, props.formatRemaining, props.formatAnnouncement, props.queue, props.disableAnimation, options.i18n],
    () => { untrack(() => controller?.sync()) },
  )
  return <div ref={node => { root = node; untrack(() => props.ref?.(node)) }} class={props.class} data-session-warning-root="" />
}
