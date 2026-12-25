import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { SessionWarningController } from '@umstack/core'
import type { SessionWarningOptions } from '@umstack/core'
import '@umstack/core/css/alert-dialog'
import '@umstack/core/css/session-warning'

export type { SessionWarningOptions } from '@umstack/core'

export interface SessionWarningProps extends SessionWarningOptions {
  class?: string
  mix?: MixValue<HTMLDivElement>
}

export function SessionWarning(handle: Handle<SessionWarningProps>) {
  let controller: SessionWarningController | undefined
  const bind = ref((node: HTMLDivElement, signal: AbortSignal) => {
    const current = controller = new SessionWarningController(node, () => handle.props)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })
  return () => {
    const { class: className, mix } = handle.props
    handle.queueTask(() => controller?.sync())
    return <div class={className} data-session-warning-root="" mix={[bind, ...(Array.isArray(mix) ? mix : mix ? [mix] : [])]} />
  }
}
