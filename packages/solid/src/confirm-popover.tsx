import { createEffect, merge, onSettled, untrack } from 'solid-js'
import type { ParentProps } from 'solid-js'
import { cls, ConfirmPopoverController } from '@umstack/core'
import type { ConfirmPopoverOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/popover'
import '@umstack/core/css/confirm-popover'

export type { ConfirmPopoverOptions } from '@umstack/core'

export interface ConfirmPopoverProps extends ConfirmPopoverOptions, ParentProps {
  class?: string
  ref?: (el: HTMLDivElement) => void
}

export function ConfirmPopover(props: ConfirmPopoverProps) {
  const contextI18n = useI18n()
  const options = merge(props, { get i18n() { return props.i18n ?? contextI18n() } })
  let root!: HTMLDivElement
  let controller: ConfirmPopoverController | undefined
  onSettled(() => {
    const current = controller = new ConfirmPopoverController(root, () => options)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.open, props.title, props.description, props.confirmLabel, props.cancelLabel, props.failedLabel, props.color, props.placement, props.showArrow, props.loading, props.disabled, props.disableAnimation, options.i18n],
    () => { untrack(() => controller?.sync()) },
  )
  return (
    <div ref={node => { root = node; untrack(() => props.ref?.(node)) }} class={cls('confirm-popover-root', props.class)}>
      <span class="confirm-popover-trigger">{props.children}</span>
    </div>
  )
}
