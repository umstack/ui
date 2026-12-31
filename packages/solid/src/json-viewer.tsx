import { omit } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { JsonViewerController } from '@umstack/core'
import type { JsonViewerOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/json-viewer'

export type { JsonTreeNode, JsonValueKind, JsonViewerLabels } from '@umstack/core'

export interface JsonViewerProps extends JsonViewerOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof JsonViewerOptions | 'children' | 'ref'> {
  ref?: (element: HTMLElement) => void
}

export function JsonViewer(props: JsonViewerProps) {
  const rest = omit(props, 'value', 'source', 'label', 'defaultExpandDepth', 'expandedPaths', 'defaultExpandedPaths',
    'onExpandedPathsChange', 'searchable', 'copyable', 'rootName', 'sortKeys', 'maxNodes', 'onCopy', 'labels', 'i18n', 'class', 'ref')
  const view = useView(
    props,
    () => [props.value, props.source, props.label, props.defaultExpandDepth, props.expandedPaths, props.searchable, props.copyable, props.rootName, props.sortKeys, props.maxNodes, props.labels],
    JsonViewerController,
  )

  return (
    <section
      aria-label={props.label}
      {...rest}
      {...view.attributes}
      ref={view.ref}
      class={['json-viewer', props.class]}
    >
      {view.children()}
    </section>
  )
}
