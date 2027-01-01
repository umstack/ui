import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { ShortcutSheetController } from '@umstack/core'
import type { ShortcutSheetOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/modal'
import '@umstack/core/css/kbd'
import '@umstack/core/css/shortcut-sheet'

export type { ShortcutGroup, ShortcutItem, ShortcutSheetOptions } from '@umstack/core'

export interface ShortcutSheetProps extends ShortcutSheetOptions {
  class?: string
  mix?: MixValue<HTMLDivElement>
}

export function ShortcutSheet(handle: Handle<ShortcutSheetProps>) {
  const contextI18n = useI18n(handle)
  const options = () => ({ ...handle.props, i18n: handle.props.i18n ?? contextI18n() })
  let controller: ShortcutSheetController | undefined
  const bind = ref((node: HTMLDivElement, signal: AbortSignal) => {
    const current = controller = new ShortcutSheetController(node, options)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })
  return () => {
    const { class: className, mix } = handle.props
    handle.queueTask(() => controller?.sync())
    return <div class={className} data-shortcut-sheet-root="" mix={[bind, ...(Array.isArray(mix) ? mix : mix ? [mix] : [])]} />
  }
}
