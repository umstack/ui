import { ref } from '@remix-run/component'
import type { Handle, MixValue, RemixNode } from '@remix-run/component'
import { cls, SwipeActionsController } from '@umstack/core'
import type { SwipeActionsOptions } from '@umstack/core'
import '@umstack/core/css/popover'
import '@umstack/core/css/swipe-actions'

export type { SwipeActionItem, SwipeActionsOptions } from '@umstack/core'

export interface SwipeActionsProps extends SwipeActionsOptions {
  class?: string
  children?: RemixNode
  mix?: MixValue<HTMLDivElement>
}

export function SwipeActions(handle: Handle<SwipeActionsProps>) {
  let controller: SwipeActionsController | undefined
  const bind = ref((node: HTMLDivElement, signal: AbortSignal) => {
    const current = controller = new SwipeActionsController(node, () => handle.props)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })
  return () => {
    const { class: className, children, mix } = handle.props
    handle.queueTask(() => controller?.sync())
    return (
      <div class={cls('swipe-actions', className)} mix={[bind, ...(Array.isArray(mix) ? mix : mix ? [mix] : [])]}>
        <div class="swipe-actions-content">{children}</div>
      </div>
    )
  }
}
