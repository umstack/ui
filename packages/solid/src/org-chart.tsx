import { createEffect, merge, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { OrgChartController } from '@umstack/core'
import type { OrgChartOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/org-chart'

export type { OrgChartLabels, OrgChartNode, OrgChartOptions, OrgChartOrientation, OrgChartSelectionMode } from '@umstack/core'

export interface OrgChartProps extends OrgChartOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof OrgChartOptions | 'children' | 'ref'> {
  ref?: (element: HTMLElement) => void
}

export function OrgChart(props: OrgChartProps) {
  const contextI18n = useI18n()
  const options = merge(props, { get i18n() { return props.i18n ?? contextI18n() } })
  const rest = omit(props, 'items', 'label', 'orientation', 'selectionMode', 'selectedKeys', 'defaultSelectedKeys',
    'expandedKeys', 'defaultExpandedKeys', 'searchable', 'hideToolbar', 'disabled', 'labels', 'i18n',
    'onSelectionChange', 'onExpandedChange', 'onAction', 'class', 'ref')
  let root!: HTMLElement
  let controller: OrgChartController | undefined
  onSettled(() => {
    const current = controller = new OrgChartController(root, () => options)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.items, props.label, props.orientation, props.selectionMode, props.selectedKeys, props.expandedKeys, props.searchable, props.hideToolbar, props.disabled, props.labels, options.i18n],
    () => { untrack(() => controller?.sync()) },
  )
  return <section aria-label={props.label} {...rest} ref={node => { root = node; untrack(() => props.ref?.(node)) }} class={['org-chart', props.class]} />
}
