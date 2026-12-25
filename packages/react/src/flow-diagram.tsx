import { useEffect, useLayoutEffect, useRef, type HTMLAttributes, type Ref } from 'react'
import { cls, FlowDiagramController } from '@umstack/core'
import type { FlowDiagramOptions } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'
import { useServerView } from './server-view.js'
import '@umstack/core/css/flow-diagram'

export type { FlowDiagramLabels, FlowDiagramOptions, FlowDiagramOrientation, FlowEdge, FlowNode, FlowNodeKind, FlowNodeStatus } from '@umstack/core'

export interface FlowDiagramProps extends FlowDiagramOptions, Omit<HTMLAttributes<HTMLElement>, keyof FlowDiagramOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLElement>
}

const useIsomorphicLayoutEffect = typeof document !== 'undefined' ? useLayoutEffect : useEffect

export function FlowDiagram(props: FlowDiagramProps) {
  const {
    nodes, edges, label, orientation, selectedNodeId, defaultSelectedNodeId,
    showSummary, showDetails, disabled, labels, onSelect, onNodeAction,
    className, ref, ...rest
  } = props
  const root = useRef<HTMLElement>(null)
  const latest = useRef(props)
  const controller = useRef<FlowDiagramController>(undefined)
  const mergedRef = useMergedRef(root, ref)

  useIsomorphicLayoutEffect(() => {
    latest.current = props
    controller.current?.sync()
  })
  useIsomorphicLayoutEffect(() => {
    const current = controller.current ??= new FlowDiagramController(root.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [])

  const server = useServerView(() => new FlowDiagramController(null, () => props))
  return <section {...server} aria-label={label} {...rest} ref={mergedRef} className={cls('flow-diagram', className)} />
}
