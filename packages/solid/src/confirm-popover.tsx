import { createEffect, onSettled, untrack } from 'solid-js'
import type { ParentProps } from 'solid-js'
import { cls, ConfirmPopoverController } from '@umstack/core'
import type { ConfirmPopoverOptions } from '@umstack/core'
import '@umstack/core/css/popover'
import '@umstack/core/css/confirm-popover'

export type { ConfirmPopoverOptions } from '@umstack/core'

export interface ConfirmPopoverProps extends ConfirmPopoverOptions, ParentProps {
  class?: string
  ref?: (el: HTMLDivElement) => void
}

export function ConfirmPopover(props: ConfirmPopoverProps) {
  let root!: HTMLDivElement
  let controller: ConfirmPopoverController | undefined
  onSettled(() => {
    const current = controller = new ConfirmPopoverController(root, () => props)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.open, props.title, props.description, props.confirmLabel, props.cancelLabel, props.failedLabel, props.color, props.placement, props.showArrow, props.loading, props.disabled, props.disableAnimation],
    () => { untrack(() => controller?.sync()) },
  )
  return (
    <div ref={node => { root = node; untrack(() => props.ref?.(node)) }} class={cls('confirm-popover-root', props.class)}>
      <span class="confirm-popover-trigger">{props.children}</span>
    </div>
  )
}
