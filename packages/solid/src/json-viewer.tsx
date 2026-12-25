import { createEffect, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { JsonViewerController } from '@umstack/core'
import type { JsonViewerOptions } from '@umstack/core'
import '@umstack/core/css/json-viewer'

export type { JsonTreeNode, JsonValueKind, JsonViewerLabels } from '@umstack/core'

export interface JsonViewerProps extends JsonViewerOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof JsonViewerOptions | 'children' | 'ref'> {
  ref?: (element: HTMLElement) => void
}

export function JsonViewer(props: JsonViewerProps) {
  const rest = omit(props, 'value', 'source', 'label', 'defaultExpandDepth', 'expandedPaths', 'defaultExpandedPaths',
    'onExpandedPathsChange', 'searchable', 'copyable', 'rootName', 'sortKeys', 'maxNodes', 'onCopy', 'labels', 'class', 'ref')
  let root!: HTMLElement
  let controller: JsonViewerController | undefined
  onSettled(() => {
    const current = controller = new JsonViewerController(root, () => props)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.value, props.source, props.label, props.defaultExpandDepth, props.expandedPaths, props.searchable, props.copyable, props.rootName, props.sortKeys, props.maxNodes, props.labels],
    () => { untrack(() => controller?.sync()) },
  )

  return (
    <section
      aria-label={props.label}
      {...rest}
      ref={node => { root = node; untrack(() => props.ref?.(node)) }}
      class={['json-viewer', props.class]}
    />
  )
}
