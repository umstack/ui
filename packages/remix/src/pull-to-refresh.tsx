import { ref } from '@remix-run/component'
import type { Handle, MixValue, RemixNode } from '@remix-run/component'
import { cls, PullToRefreshController } from '@umstack/core'
import type { PullToRefreshOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/pull-to-refresh'

export type { PullToRefreshOptions, PullToRefreshState } from '@umstack/core'

export interface PullToRefreshProps extends PullToRefreshOptions {
  class?: string
  children?: RemixNode
  mix?: MixValue<HTMLDivElement>
}

export function PullToRefresh(handle: Handle<PullToRefreshProps>) {
  const contextI18n = useI18n(handle)
  const options = () => ({ ...handle.props, i18n: handle.props.i18n ?? contextI18n() })
  let controller: PullToRefreshController | undefined
  const bind = ref((node: HTMLDivElement, signal: AbortSignal) => {
    const current = controller = new PullToRefreshController(node, options)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })
  return () => {
    const { class: className, children, mix } = handle.props
    handle.queueTask(() => controller?.sync())
    return (
      <div class={cls('pull-to-refresh', className)} mix={[bind, ...(Array.isArray(mix) ? mix : mix ? [mix] : [])]}>
        <div class="pull-to-refresh-content">{children}</div>
      </div>
    )
  }
}
