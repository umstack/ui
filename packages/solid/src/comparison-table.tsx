import { omit } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { ComparisonTableController } from '@umstack/core'
import type { ComparisonTableOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/comparison-table'

export type { ComparisonCellObject, ComparisonCellStatus, ComparisonCellValue, ComparisonColumn, ComparisonRow, ComparisonTableLabels, ComparisonTableOptions } from '@umstack/core'

export interface ComparisonTableProps extends ComparisonTableOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof ComparisonTableOptions | 'children' | 'ref'> {
  ref?: (element: HTMLElement) => void
}

export function ComparisonTable(props: ComparisonTableProps) {
  const rest = omit(props, 'columns', 'rows', 'label', 'differencesOnly', 'defaultDifferencesOnly', 'highlightedColumn',
    'stickyHeader', 'hideToolbar', 'collapsibleGroups', 'labels', 'onDifferencesOnlyChange', 'onColumnAction', 'i18n', 'class', 'ref')
  const view = useView(
    props,
    () => [props.columns, props.rows, props.label, props.differencesOnly, props.highlightedColumn, props.stickyHeader, props.hideToolbar, props.collapsibleGroups, props.labels],
    ComparisonTableController,
  )

  return (
    <section aria-label={props.label} {...rest} {...view.attributes} ref={view.ref} class={['comparison-table', props.class]}>
      {view.children()}
    </section>
  )
}
