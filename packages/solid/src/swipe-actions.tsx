import { createEffect, merge, onSettled, untrack } from 'solid-js'
import type { ParentProps } from 'solid-js'
import { cls, SwipeActionsController } from '@umstack/core'
import type { SwipeActionsOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/popover'
import '@umstack/core/css/swipe-actions'

export type { SwipeActionItem, SwipeActionsOptions } from '@umstack/core'

export interface SwipeActionsProps extends SwipeActionsOptions, ParentProps {
  class?: string
  ref?: (el: HTMLDivElement) => void
}

export function SwipeActions(props: SwipeActionsProps) {
  const contextI18n = useI18n()
  const options = merge(props, { get i18n() { return props.i18n ?? contextI18n() } })
  let root!: HTMLDivElement
  let controller: SwipeActionsController | undefined
  onSettled(() => {
    const current = controller = new SwipeActionsController(root, () => options)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.leadingActions, props.trailingActions, props.menuLabel, props.threshold, props.disabled, props.disableAnimation, options.i18n],
    () => { untrack(() => controller?.sync()) },
  )
  return (
    <div ref={node => { root = node; untrack(() => props.ref?.(node)) }} class={cls('swipe-actions', props.class)}>
      <div class="swipe-actions-content">{props.children}</div>
    </div>
  )
}
