import type { Handle, MixValue } from '@remix-run/component'
import { cls, JsonViewerController } from '@umstack/core'
import type { JsonViewerOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/json-viewer'

export type { JsonTreeNode, JsonValueKind, JsonViewerLabels } from '@umstack/core'

export interface JsonViewerProps extends JsonViewerOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

export function JsonViewer(handle: Handle<JsonViewerProps>) {
  const render = useView(handle, JsonViewerController)

  return () => {
    const { id, label, class: className, mix } = handle.props
    const { attributes, content, bind } = render()
    return <section id={id} class={cls('json-viewer', className)} aria-label={label} {...attributes} mix={[bind, mix]}>{content}</section>
  }
}
