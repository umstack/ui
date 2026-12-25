import type { HTMLAttributes, Ref } from 'react'
import { cls, JsonViewerController, jsonViewerView } from '@umstack/core'
import type { JsonViewerOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/json-viewer'

export type { JsonTreeNode, JsonValueKind, JsonViewerLabels } from '@umstack/core'

export interface JsonViewerProps extends JsonViewerOptions, Omit<HTMLAttributes<HTMLElement>, keyof JsonViewerOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLElement>
}

export function JsonViewer(props: JsonViewerProps) {
  const {
    value, source, label, defaultExpandDepth, expandedPaths, defaultExpandedPaths,
    onExpandedPathsChange, searchable, copyable, rootName, sortKeys, maxNodes, onCopy, labels,
    className, ref, ...rest
  } = props
  const view = useView(props, ref, jsonViewerView, JsonViewerController)

  return <section aria-label={label} {...rest} {...view} className={cls('json-viewer', className)} />
}
