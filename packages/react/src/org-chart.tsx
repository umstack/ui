import type { HTMLAttributes, Ref } from 'react'
import { cls, OrgChartController } from '@umstack/core'
import type { OrgChartOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/org-chart'

export type { OrgChartLabels, OrgChartNode, OrgChartOptions, OrgChartOrientation, OrgChartSelectionMode } from '@umstack/core'

export interface OrgChartProps extends OrgChartOptions, Omit<HTMLAttributes<HTMLElement>, keyof OrgChartOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLElement>
}

export function OrgChart(props: OrgChartProps) {
  const {
    items, label, orientation, selectionMode, selectedKeys, defaultSelectedKeys,
    expandedKeys, defaultExpandedKeys, searchable, hideToolbar, disabled, labels, i18n,
    onSelectionChange, onExpandedChange, onAction,
    className, ref, ...rest
  } = props
  const view = useView(props, ref, OrgChartController)

  return <section aria-label={label} {...rest} {...view} className={cls('org-chart', className)} />
}
