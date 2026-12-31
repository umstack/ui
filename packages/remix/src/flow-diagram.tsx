import type { Handle, MixValue } from '@remix-run/component'
import { cls, FlowDiagramController } from '@umstack/core'
import type { FlowDiagramOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/flow-diagram'

export type { FlowDiagramLabels, FlowDiagramOptions, FlowDiagramOrientation, FlowEdge, FlowNode, FlowNodeKind, FlowNodeStatus } from '@umstack/core'

export interface FlowDiagramProps extends FlowDiagramOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

export function FlowDiagram(handle: Handle<FlowDiagramProps>) {
  const render = useView(handle, FlowDiagramController)

  return () => {
    const { id, label, class: className, mix } = handle.props
    const { attributes, content, bind } = render()
    return <section id={id} class={cls('flow-diagram', className)} aria-label={label} {...attributes} mix={[bind, mix]}>{content}</section>
  }
}
