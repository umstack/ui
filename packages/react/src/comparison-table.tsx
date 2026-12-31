import type { HTMLAttributes, Ref } from 'react'
import { cls, ComparisonTableController } from '@umstack/core'
import type { ComparisonTableOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/comparison-table'

export type { ComparisonCellObject, ComparisonCellStatus, ComparisonCellValue, ComparisonColumn, ComparisonRow, ComparisonTableLabels, ComparisonTableOptions } from '@umstack/core'

export interface ComparisonTableProps extends ComparisonTableOptions, Omit<HTMLAttributes<HTMLElement>, keyof ComparisonTableOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLElement>
}

export function ComparisonTable(props: ComparisonTableProps) {
  const {
    columns, rows, label, differencesOnly, defaultDifferencesOnly, highlightedColumn,
    stickyHeader, hideToolbar, collapsibleGroups, labels, i18n, onDifferencesOnlyChange, onColumnAction,
    className, ref, ...rest
  } = props
  const view = useView(props, ref, ComparisonTableController)

  return <section aria-label={label} {...rest} {...view} className={cls('comparison-table', className)} />
}
