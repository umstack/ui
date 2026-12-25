import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, FlowDiagramController } from '@umstack/core'
import type { FlowDiagramOptions } from '@umstack/core'
import { serverViewProps } from './server-view.js'
import '@umstack/core/css/flow-diagram'

export type { FlowDiagramLabels, FlowDiagramOptions, FlowDiagramOrientation, FlowEdge, FlowNode, FlowNodeKind, FlowNodeStatus } from '@umstack/core'

export interface FlowDiagramProps extends FlowDiagramOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

export function FlowDiagram(handle: Handle<FlowDiagramProps>) {
  let controller: FlowDiagramController | undefined
  const server = serverViewProps(new FlowDiagramController(null, () => handle.props))
  const bind = ref((node: HTMLElement, signal: AbortSignal) => {
    const current = controller = new FlowDiagramController(node, () => handle.props)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })

  return () => {
    const { id, label, class: className, mix } = handle.props
    handle.queueTask(() => controller?.sync())
    return <section {...server} id={id} class={cls('flow-diagram', className)} aria-label={label} mix={[bind, mix]} />
  }
}
