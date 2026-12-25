import { useEffect, useLayoutEffect, useRef, type HTMLAttributes, type Ref } from 'react'
import { cls, PivotTableController } from '@umstack/core'
import type { PivotTableOptions } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'
import { useServerView } from './server-view.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/pivot-table'

export type { PivotAggregatorFn, PivotAggregatorName, PivotCellSelection, PivotSort, PivotSortDirection, PivotTableLabels, PivotTableOptions } from '@umstack/core'

export interface PivotTableProps extends PivotTableOptions, Omit<HTMLAttributes<HTMLElement>, keyof PivotTableOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLElement>
}

const useIsomorphicLayoutEffect = typeof document !== 'undefined' ? useLayoutEffect : useEffect

export function PivotTable(props: PivotTableProps) {
  const {
    data, rows, columns, valueField, aggregator, defaultAggregator, customAggregator,
    sort, defaultSort, expandedKeys, defaultExpandedKeys, showRowTotals, showColumnTotals,
    showAggregatorControl, virtualized, rowHeight, maxHeight, formatValue, locale, selectableCells, label, labels, i18n,
    onAggregatorChange, onSortChange, onExpandedChange, onCellSelect,
    className, ref, ...rest
  } = props
  const contextI18n = useI18n()
  const options = { ...props, i18n: props.i18n ?? contextI18n }
  const root = useRef<HTMLElement>(null)
  const latest = useRef(options)
  const controller = useRef<PivotTableController>(undefined)
  const mergedRef = useMergedRef(root, ref)

  useIsomorphicLayoutEffect(() => {
    latest.current = options
    controller.current?.sync()
  })
  useIsomorphicLayoutEffect(() => {
    const current = controller.current ??= new PivotTableController(root.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [])

  const server = useServerView(() => new PivotTableController(null, () => options))
  return <section {...server} aria-label={label} {...rest} ref={mergedRef} className={cls('pivot-table', className)} />
}
