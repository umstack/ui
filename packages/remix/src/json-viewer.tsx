import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, JsonViewerController } from '@umstack/core'
import type { JsonViewerOptions } from '@umstack/core'
import '@umstack/core/css/json-viewer'

export type { JsonTreeNode, JsonValueKind, JsonViewerLabels } from '@umstack/core'

export interface JsonViewerProps extends JsonViewerOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

export function JsonViewer(handle: Handle<JsonViewerProps>) {
  let controller: JsonViewerController | undefined
  const bind = ref((node: HTMLElement, signal: AbortSignal) => {
    const current = controller = new JsonViewerController(node, () => handle.props)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })

  return () => {
    const { id, label, class: className, mix } = handle.props
    handle.queueTask(() => controller?.sync())
    return <section id={id} class={cls('json-viewer', className)} aria-label={label} mix={[bind, mix]} />
  }
}
