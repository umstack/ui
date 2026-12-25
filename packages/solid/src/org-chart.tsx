import { createEffect, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { OrgChartController } from '@umstack/core'
import type { OrgChartOptions } from '@umstack/core'
import '@umstack/core/css/org-chart'

export type { OrgChartLabels, OrgChartNode, OrgChartOptions, OrgChartOrientation, OrgChartSelectionMode } from '@umstack/core'

export interface OrgChartProps extends OrgChartOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof OrgChartOptions | 'children' | 'ref'> {
  ref?: (element: HTMLElement) => void
}

export function OrgChart(props: OrgChartProps) {
  const rest = omit(props, 'items', 'label', 'orientation', 'selectionMode', 'selectedKeys', 'defaultSelectedKeys',
    'expandedKeys', 'defaultExpandedKeys', 'searchable', 'hideToolbar', 'disabled', 'labels',
    'onSelectionChange', 'onExpandedChange', 'onAction', 'class', 'ref')
  let root!: HTMLElement
  let controller: OrgChartController | undefined
  onSettled(() => {
    const current = controller = new OrgChartController(root, () => props)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.items, props.label, props.orientation, props.selectionMode, props.selectedKeys, props.expandedKeys, props.searchable, props.hideToolbar, props.disabled, props.labels],
    () => { untrack(() => controller?.sync()) },
  )
  return <section aria-label={props.label} {...rest} ref={node => { root = node; untrack(() => props.ref?.(node)) }} class={['org-chart', props.class]} />
}
