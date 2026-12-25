import { createEffect, merge, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { PivotTableController } from '@umstack/core'
import type { PivotTableOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/pivot-table'

export type { PivotAggregatorFn, PivotAggregatorName, PivotCellSelection, PivotSort, PivotSortDirection, PivotTableLabels, PivotTableOptions } from '@umstack/core'

export interface PivotTableProps extends PivotTableOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof PivotTableOptions | 'children' | 'ref'> {
  ref?: (element: HTMLElement) => void
}

export function PivotTable(props: PivotTableProps) {
  const contextI18n = useI18n()
  const options = merge(props, { get i18n() { return props.i18n ?? contextI18n() } })
  const rest = omit(props, 'data', 'rows', 'columns', 'valueField', 'aggregator', 'defaultAggregator', 'customAggregator',
    'sort', 'defaultSort', 'expandedKeys', 'defaultExpandedKeys', 'showRowTotals', 'showColumnTotals',
    'showAggregatorControl', 'virtualized', 'rowHeight', 'maxHeight', 'formatValue', 'locale', 'selectableCells', 'label', 'labels', 'i18n',
    'onAggregatorChange', 'onSortChange', 'onExpandedChange', 'onCellSelect', 'class', 'ref')
  let root!: HTMLElement
  let controller: PivotTableController | undefined
  onSettled(() => {
    const current = controller = new PivotTableController(root, () => options)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.data, props.rows, props.columns, props.valueField, props.aggregator, props.customAggregator, props.sort, props.expandedKeys, props.showRowTotals, props.showColumnTotals, props.showAggregatorControl, props.virtualized, props.rowHeight, props.maxHeight, props.formatValue, props.locale, props.selectableCells, props.label, props.labels, options.i18n],
    () => { untrack(() => controller?.sync()) },
  )
  return <section aria-label={props.label} {...rest} ref={node => { root = node; untrack(() => props.ref?.(node)) }} class={['pivot-table', props.class]} />
}
