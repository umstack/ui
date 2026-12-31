import { omit } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { OrgChartController } from '@umstack/core'
import type { OrgChartOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/org-chart'

export type { OrgChartLabels, OrgChartNode, OrgChartOptions, OrgChartOrientation, OrgChartSelectionMode } from '@umstack/core'

export interface OrgChartProps extends OrgChartOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof OrgChartOptions | 'children' | 'ref'> {
  ref?: (element: HTMLElement) => void
}

export function OrgChart(props: OrgChartProps) {
  const rest = omit(props, 'items', 'label', 'orientation', 'selectionMode', 'selectedKeys', 'defaultSelectedKeys',
    'expandedKeys', 'defaultExpandedKeys', 'searchable', 'hideToolbar', 'disabled', 'labels', 'i18n',
    'onSelectionChange', 'onExpandedChange', 'onAction', 'class', 'ref')
  const view = useView(
    props,
    () => [props.items, props.label, props.orientation, props.selectionMode, props.selectedKeys, props.expandedKeys, props.searchable, props.hideToolbar, props.disabled, props.labels],
    OrgChartController,
  )

  return (
    <section aria-label={props.label} {...rest} {...view.attributes} ref={view.ref} class={['org-chart', props.class]}>
      {view.children()}
    </section>
  )
}
