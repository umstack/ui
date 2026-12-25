import { useEffect, useLayoutEffect, useRef, type HTMLAttributes, type Ref } from 'react'
import { cls, OrgChartController } from '@umstack/core'
import type { OrgChartOptions } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'
import { useServerView } from './server-view.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/org-chart'

export type { OrgChartLabels, OrgChartNode, OrgChartOptions, OrgChartOrientation, OrgChartSelectionMode } from '@umstack/core'

export interface OrgChartProps extends OrgChartOptions, Omit<HTMLAttributes<HTMLElement>, keyof OrgChartOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLElement>
}

const useIsomorphicLayoutEffect = typeof document !== 'undefined' ? useLayoutEffect : useEffect

export function OrgChart(props: OrgChartProps) {
  const {
    items, label, orientation, selectionMode, selectedKeys, defaultSelectedKeys,
    expandedKeys, defaultExpandedKeys, searchable, hideToolbar, disabled, labels, i18n,
    onSelectionChange, onExpandedChange, onAction,
    className, ref, ...rest
  } = props
  const contextI18n = useI18n()
  const options = { ...props, i18n: props.i18n ?? contextI18n }
  const root = useRef<HTMLElement>(null)
  const latest = useRef(options)
  const controller = useRef<OrgChartController>(undefined)
  const mergedRef = useMergedRef(root, ref)

  useIsomorphicLayoutEffect(() => {
    latest.current = options
    controller.current?.sync()
  })
  useIsomorphicLayoutEffect(() => {
    const current = controller.current ??= new OrgChartController(root.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [])

  const server = useServerView(() => new OrgChartController(null, () => options))
  return <section {...server} aria-label={label} {...rest} ref={mergedRef} className={cls('org-chart', className)} />
}
