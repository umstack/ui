import { createEffect, merge, onSettled, Show, untrack } from 'solid-js'
import type { ParentProps } from 'solid-js'
import { cls, SelectionBarController } from '@umstack/core'
import type { SelectionBarOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/selection-bar'

export type { SelectionBarAction, SelectionBarOptions } from '@umstack/core'

export interface SelectionBarProps extends SelectionBarOptions, ParentProps {
  class?: string
  ref?: (el: HTMLDivElement) => void
}

export function SelectionBar(props: SelectionBarProps) {
  const contextI18n = useI18n()
  const options = merge(props, { get i18n() { return props.i18n ?? contextI18n() } })
  let root!: HTMLDivElement
  let controller: SelectionBarController | undefined
  onSettled(() => {
    const current = controller = new SelectionBarController(root, () => options)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.count, props.total, props.open, props.placement, props.label, props.formatCount, props.clearLabel, props.selectAllLabel, props.actions, props.dismissOnEscape, props.disableAnimation, props.onClear, props.onSelectAll, options.i18n],
    () => { untrack(() => controller?.sync()) },
  )
  return (
    <div ref={node => { root = node; untrack(() => props.ref?.(node)) }} class={cls('selection-bar', props.class)} hidden>
      <Show when={props.children != null}><div class="selection-bar-slot">{props.children}</div></Show>
    </div>
  )
}
