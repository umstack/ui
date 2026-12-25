import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, FlowDiagramController } from '@umstack/core'
import type { FlowDiagramOptions } from '@umstack/core'
import { serverViewProps } from './server-view.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/flow-diagram'

export type { FlowDiagramLabels, FlowDiagramOptions, FlowDiagramOrientation, FlowEdge, FlowNode, FlowNodeKind, FlowNodeStatus } from '@umstack/core'

export interface FlowDiagramProps extends FlowDiagramOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

export function FlowDiagram(handle: Handle<FlowDiagramProps>) {
  const contextI18n = useI18n(handle)
  const options = () => ({ ...handle.props, i18n: handle.props.i18n ?? contextI18n() })
  let controller: FlowDiagramController | undefined
  const server = serverViewProps(new FlowDiagramController(null, options))
  const bind = ref((node: HTMLElement, signal: AbortSignal) => {
    const current = controller = new FlowDiagramController(node, options)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })

  return () => {
    const { id, label, class: className, mix } = handle.props
    handle.queueTask(() => controller?.sync())
    return <section {...server} id={id} class={cls('flow-diagram', className)} aria-label={label} mix={[bind, mix]} />
  }
}
