import { createEffect, merge, onSettled, untrack } from 'solid-js'
import { ShortcutSheetController } from '@umstack/core'
import type { ShortcutSheetOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/modal'
import '@umstack/core/css/kbd'
import '@umstack/core/css/shortcut-sheet'

export type { ShortcutGroup, ShortcutItem, ShortcutSheetOptions } from '@umstack/core'

export interface ShortcutSheetProps extends ShortcutSheetOptions {
  class?: string
  ref?: (el: HTMLDivElement) => void
}

export function ShortcutSheet(props: ShortcutSheetProps) {
  const contextI18n = useI18n()
  const options = merge(props, { get i18n() { return props.i18n ?? contextI18n() } })
  let root!: HTMLDivElement
  let controller: ShortcutSheetController | undefined
  onSettled(() => {
    const current = controller = new ShortcutSheetController(root, () => options)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.groups, props.open, props.hotkey, props.searchable, props.label, props.searchPlaceholder, props.emptyContent, props.closeLabel, props.formatResults, props.locale, props.queue, props.disableAnimation, options.i18n],
    () => { untrack(() => controller?.sync()) },
  )
  return <div ref={node => { root = node; untrack(() => props.ref?.(node)) }} class={props.class} data-shortcut-sheet-root="" />
}
