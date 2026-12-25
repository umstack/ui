import { createEffect, onSettled, untrack } from 'solid-js'
import { ShortcutSheetController } from '@umstack/core'
import type { ShortcutSheetOptions } from '@umstack/core'
import '@umstack/core/css/modal'
import '@umstack/core/css/kbd'
import '@umstack/core/css/shortcut-sheet'

export type { ShortcutGroup, ShortcutItem, ShortcutSheetOptions } from '@umstack/core'

export interface ShortcutSheetProps extends ShortcutSheetOptions {
  class?: string
  ref?: (el: HTMLDivElement) => void
}

export function ShortcutSheet(props: ShortcutSheetProps) {
  let root!: HTMLDivElement
  let controller: ShortcutSheetController | undefined
  onSettled(() => {
    const current = controller = new ShortcutSheetController(root, () => props)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.groups, props.open, props.hotkey, props.searchable, props.label, props.searchPlaceholder, props.emptyContent, props.closeLabel, props.formatResults, props.locale, props.queue, props.disableAnimation],
    () => { untrack(() => controller?.sync()) },
  )
  return <div ref={node => { root = node; untrack(() => props.ref?.(node)) }} class={props.class} style={{ display: 'contents' }} />
}
