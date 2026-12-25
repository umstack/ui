import { createEffect, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { ComparisonTableController } from '@umstack/core'
import type { ComparisonTableOptions } from '@umstack/core'
import '@umstack/core/css/comparison-table'

export type { ComparisonCellObject, ComparisonCellStatus, ComparisonCellValue, ComparisonColumn, ComparisonRow, ComparisonTableLabels, ComparisonTableOptions } from '@umstack/core'

export interface ComparisonTableProps extends ComparisonTableOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof ComparisonTableOptions | 'children' | 'ref'> {
  ref?: (element: HTMLElement) => void
}

export function ComparisonTable(props: ComparisonTableProps) {
  const rest = omit(props, 'columns', 'rows', 'label', 'differencesOnly', 'defaultDifferencesOnly', 'highlightedColumn',
    'stickyHeader', 'hideToolbar', 'collapsibleGroups', 'labels', 'onDifferencesOnlyChange', 'onColumnAction', 'class', 'ref')
  let root!: HTMLElement
  let controller: ComparisonTableController | undefined
  onSettled(() => {
    const current = controller = new ComparisonTableController(root, () => props)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.columns, props.rows, props.label, props.differencesOnly, props.highlightedColumn, props.stickyHeader, props.hideToolbar, props.collapsibleGroups, props.labels],
    () => { untrack(() => controller?.sync()) },
  )
  return <section aria-label={props.label} {...rest} ref={node => { root = node; untrack(() => props.ref?.(node)) }} class={['comparison-table', props.class]} />
}
