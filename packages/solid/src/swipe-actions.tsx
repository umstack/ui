import { createEffect, onSettled, untrack } from 'solid-js'
import type { ParentProps } from 'solid-js'
import { cls, SwipeActionsController } from '@umstack/core'
import type { SwipeActionsOptions } from '@umstack/core'
import '@umstack/core/css/popover'
import '@umstack/core/css/swipe-actions'

export type { SwipeActionItem, SwipeActionsOptions } from '@umstack/core'

export interface SwipeActionsProps extends SwipeActionsOptions, ParentProps {
  class?: string
  ref?: (el: HTMLDivElement) => void
}

export function SwipeActions(props: SwipeActionsProps) {
  let root!: HTMLDivElement
  let controller: SwipeActionsController | undefined
  onSettled(() => {
    const current = controller = new SwipeActionsController(root, () => props)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.leadingActions, props.trailingActions, props.menuLabel, props.threshold, props.disabled, props.disableAnimation],
    () => { untrack(() => controller?.sync()) },
  )
  return (
    <div ref={node => { root = node; untrack(() => props.ref?.(node)) }} class={cls('swipe-actions', props.class)}>
      <div class="swipe-actions-content">{props.children}</div>
    </div>
  )
}
