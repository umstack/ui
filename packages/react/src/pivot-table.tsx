import type { HTMLAttributes, Ref } from 'react'
import { cls, PivotTableController } from '@umstack/core'
import type { PivotTableOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/pivot-table'

export type { PivotAggregatorFn, PivotAggregatorName, PivotCellSelection, PivotSort, PivotSortDirection, PivotTableLabels, PivotTableOptions } from '@umstack/core'

export interface PivotTableProps extends PivotTableOptions, Omit<HTMLAttributes<HTMLElement>, keyof PivotTableOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLElement>
}

export function PivotTable(props: PivotTableProps) {
  const {
    data, rows, columns, valueField, aggregator, defaultAggregator, customAggregator,
    sort, defaultSort, expandedKeys, defaultExpandedKeys, showRowTotals, showColumnTotals,
    showAggregatorControl, virtualized, rowHeight, maxHeight, formatValue, locale, selectableCells, label, labels, i18n,
    onAggregatorChange, onSortChange, onExpandedChange, onCellSelect,
    className, ref, ...rest
  } = props
  const view = useView(props, ref, PivotTableController)

  return <section aria-label={label} {...rest} {...view} className={cls('pivot-table', className)} />
}
