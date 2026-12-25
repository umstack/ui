import { useEffect, useLayoutEffect, useRef, type HTMLAttributes, type Ref } from 'react'
import { cls, OrgChartController } from '@umstack/core'
import type { OrgChartOptions } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'
import { useServerView } from './server-view.js'
import '@umstack/core/css/org-chart'

export type { OrgChartLabels, OrgChartNode, OrgChartOptions, OrgChartOrientation, OrgChartSelectionMode } from '@umstack/core'

export interface OrgChartProps extends OrgChartOptions, Omit<HTMLAttributes<HTMLElement>, keyof OrgChartOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLElement>
}

const useIsomorphicLayoutEffect = typeof document !== 'undefined' ? useLayoutEffect : useEffect

export function OrgChart(props: OrgChartProps) {
  const {
    items, label, orientation, selectionMode, selectedKeys, defaultSelectedKeys,
    expandedKeys, defaultExpandedKeys, searchable, hideToolbar, disabled, labels,
    onSelectionChange, onExpandedChange, onAction,
    className, ref, ...rest
  } = props
  const root = useRef<HTMLElement>(null)
  const latest = useRef(props)
  const controller = useRef<OrgChartController>(undefined)
  const mergedRef = useMergedRef(root, ref)

  useIsomorphicLayoutEffect(() => {
    latest.current = props
    controller.current?.sync()
  })
  useIsomorphicLayoutEffect(() => {
    const current = controller.current ??= new OrgChartController(root.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [])

  const server = useServerView(() => new OrgChartController(null, () => props))
  return <section {...server} aria-label={label} {...rest} ref={mergedRef} className={cls('org-chart', className)} />
}
