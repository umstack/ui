import { ref } from '@remix-run/component'
import type { Handle, MixValue, RemixNode } from '@remix-run/component'
import { cls, ConfirmPopoverController } from '@umstack/core'
import type { ConfirmPopoverOptions } from '@umstack/core'
import '@umstack/core/css/popover'
import '@umstack/core/css/confirm-popover'

export type { ConfirmPopoverOptions } from '@umstack/core'

export interface ConfirmPopoverProps extends ConfirmPopoverOptions {
  class?: string
  children?: RemixNode
  mix?: MixValue<HTMLDivElement>
}

export function ConfirmPopover(handle: Handle<ConfirmPopoverProps>) {
  let controller: ConfirmPopoverController | undefined
  const bind = ref((node: HTMLDivElement, signal: AbortSignal) => {
    const current = controller = new ConfirmPopoverController(node, () => handle.props)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })
  return () => {
    const { class: className, children, mix } = handle.props
    handle.queueTask(() => controller?.sync())
    return (
      <div class={cls('confirm-popover-root', className)} mix={[bind, ...(Array.isArray(mix) ? mix : mix ? [mix] : [])]}>
        <span class="confirm-popover-trigger">{children}</span>
      </div>
    )
  }
}
