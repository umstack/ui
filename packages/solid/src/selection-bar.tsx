import { createEffect, onSettled, Show, untrack } from 'solid-js'
import type { ParentProps } from 'solid-js'
import { cls, SelectionBarController } from '@umstack/core'
import type { SelectionBarOptions } from '@umstack/core'
import '@umstack/core/css/selection-bar'

export type { SelectionBarAction, SelectionBarOptions } from '@umstack/core'

export interface SelectionBarProps extends SelectionBarOptions, ParentProps {
  class?: string
  ref?: (el: HTMLDivElement) => void
}

export function SelectionBar(props: SelectionBarProps) {
  let root!: HTMLDivElement
  let controller: SelectionBarController | undefined
  onSettled(() => {
    const current = controller = new SelectionBarController(root, () => props)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.count, props.total, props.open, props.placement, props.label, props.formatCount, props.clearLabel, props.selectAllLabel, props.actions, props.dismissOnEscape, props.disableAnimation, props.onClear, props.onSelectAll],
    () => { untrack(() => controller?.sync()) },
  )
  return (
    <div ref={node => { root = node; untrack(() => props.ref?.(node)) }} class={cls('selection-bar', props.class)} hidden>
      <Show when={props.children != null}><div class="selection-bar-slot">{props.children}</div></Show>
    </div>
  )
}
