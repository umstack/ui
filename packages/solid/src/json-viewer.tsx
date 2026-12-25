import { createEffect, merge, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { JsonViewerController, jsonViewerView } from '@umstack/core'
import type { JsonViewerOptions } from '@umstack/core'
import { firstContent } from './view-content.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/json-viewer'

export type { JsonTreeNode, JsonValueKind, JsonViewerLabels } from '@umstack/core'

export interface JsonViewerProps extends JsonViewerOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof JsonViewerOptions | 'children' | 'ref'> {
  ref?: (element: HTMLElement) => void
}

export function JsonViewer(props: JsonViewerProps) {
  const contextI18n = useI18n()
  const options = merge(props, { get i18n() { return props.i18n ?? contextI18n() } })
  const rest = omit(props, 'value', 'source', 'label', 'defaultExpandDepth', 'expandedPaths', 'defaultExpandedPaths',
    'onExpandedPathsChange', 'searchable', 'copyable', 'rootName', 'sortKeys', 'maxNodes', 'onCopy', 'labels', 'i18n', 'class', 'ref')
  let root!: HTMLElement
  let controller: JsonViewerController | undefined
  const first = untrack(() => firstContent(() => jsonViewerView(options)))
  onSettled(() => {
    const current = controller = new JsonViewerController(root, () => options)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.value, props.source, props.label, props.defaultExpandDepth, props.expandedPaths, props.searchable, props.copyable, props.rootName, props.sortKeys, props.maxNodes, props.labels, options.i18n],
    () => { untrack(() => controller?.sync()) },
  )

  return (
    <section
      aria-label={props.label}
      {...rest}
      {...first.attributes}
      ref={node => { root = node; untrack(() => props.ref?.(node)) }}
      class={['json-viewer', props.class]}
    >
      {first.children()}
    </section>
  )
}
