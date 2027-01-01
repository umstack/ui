import { ref } from '@remix-run/component'
import type { Handle, MixValue, RemixNode } from '@remix-run/component'
import { cls, SelectionBarController } from '@umstack/core'
import type { SelectionBarOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/selection-bar'

export type { SelectionBarAction, SelectionBarOptions } from '@umstack/core'

export interface SelectionBarProps extends SelectionBarOptions {
  class?: string
  children?: RemixNode
  mix?: MixValue<HTMLDivElement>
}

export function SelectionBar(handle: Handle<SelectionBarProps>) {
  const contextI18n = useI18n(handle)
  const options = () => ({ ...handle.props, i18n: handle.props.i18n ?? contextI18n() })
  let controller: SelectionBarController | undefined
  const bind = ref((node: HTMLDivElement, signal: AbortSignal) => {
    const current = controller = new SelectionBarController(node, options)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })
  return () => {
    const { class: className, children, mix } = handle.props
    handle.queueTask(() => controller?.sync())
    return (
      <div class={cls('selection-bar', className)} hidden mix={[bind, ...(Array.isArray(mix) ? mix : mix ? [mix] : [])]}>
        {children != null && <div class="selection-bar-slot">{children}</div>}
      </div>
    )
  }
}
