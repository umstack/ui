import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { ShortcutSheetController } from '@umstack/core'
import type { ShortcutSheetOptions } from '@umstack/core'
import '@umstack/core/css/modal'
import '@umstack/core/css/kbd'
import '@umstack/core/css/shortcut-sheet'

export type { ShortcutGroup, ShortcutItem, ShortcutSheetOptions } from '@umstack/core'

export interface ShortcutSheetProps extends ShortcutSheetOptions {
  class?: string
  mix?: MixValue<HTMLDivElement>
}

export function ShortcutSheet(handle: Handle<ShortcutSheetProps>) {
  let controller: ShortcutSheetController | undefined
  const bind = ref((node: HTMLDivElement, signal: AbortSignal) => {
    const current = controller = new ShortcutSheetController(node, () => handle.props)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })
  return () => {
    const { class: className, mix } = handle.props
    handle.queueTask(() => controller?.sync())
    return <div class={className} data-shortcut-sheet-root="" mix={[bind, ...(Array.isArray(mix) ? mix : mix ? [mix] : [])]} />
  }
}
