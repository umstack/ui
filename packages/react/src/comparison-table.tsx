import { useEffect, useLayoutEffect, useRef, type HTMLAttributes, type Ref } from 'react'
import { cls, ComparisonTableController } from '@umstack/core'
import type { ComparisonTableOptions } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'
import { useServerView } from './server-view.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/comparison-table'

export type { ComparisonCellObject, ComparisonCellStatus, ComparisonCellValue, ComparisonColumn, ComparisonRow, ComparisonTableLabels, ComparisonTableOptions } from '@umstack/core'

export interface ComparisonTableProps extends ComparisonTableOptions, Omit<HTMLAttributes<HTMLElement>, keyof ComparisonTableOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLElement>
}

const useIsomorphicLayoutEffect = typeof document !== 'undefined' ? useLayoutEffect : useEffect

export function ComparisonTable(props: ComparisonTableProps) {
  const {
    columns, rows, label, differencesOnly, defaultDifferencesOnly, highlightedColumn,
    stickyHeader, hideToolbar, collapsibleGroups, labels, i18n, onDifferencesOnlyChange, onColumnAction,
    className, ref, ...rest
  } = props
  const contextI18n = useI18n()
  const options = { ...props, i18n: props.i18n ?? contextI18n }
  const root = useRef<HTMLElement>(null)
  const latest = useRef(options)
  const controller = useRef<ComparisonTableController>(undefined)
  const mergedRef = useMergedRef(root, ref)

  useIsomorphicLayoutEffect(() => {
    latest.current = options
    controller.current?.sync()
  })
  useIsomorphicLayoutEffect(() => {
    const current = controller.current ??= new ComparisonTableController(root.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [])

  const server = useServerView(() => new ComparisonTableController(null, () => options))
  return <section {...server} aria-label={label} {...rest} ref={mergedRef} className={cls('comparison-table', className)} />
}
