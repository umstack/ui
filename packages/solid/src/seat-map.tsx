import { createEffect, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { SeatMapController } from '@umstack/core'
import type { SeatMapOptions } from '@umstack/core'
import '@umstack/core/css/seat-map'

export type { SeatMapItem, SeatMapLabels, SeatMapMode, SeatMapOptions, SeatMapSelectionMode, SeatMapZone, SeatStatus } from '@umstack/core'

export interface SeatMapProps extends SeatMapOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof SeatMapOptions | 'children' | 'ref'> {
  ref?: (element: HTMLElement) => void
}

export function SeatMap(props: SeatMapProps) {
  const rest = omit(props, 'items', 'zones', 'mode', 'label', 'stageLabel', 'selectionMode', 'selectedIds', 'defaultSelectedIds',
    'maxSelected', 'name', 'required', 'disabled', 'readOnly', 'errorMessage', 'showLegend', 'showZoom', 'labels',
    'onSelectionChange', 'onItemAction', 'class', 'ref')
  let root!: HTMLElement
  let controller: SeatMapController | undefined
  onSettled(() => {
    const current = controller = new SeatMapController(root, () => props)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.items, props.zones, props.mode, props.label, props.stageLabel, props.selectionMode, props.selectedIds, props.maxSelected, props.name, props.required, props.disabled, props.readOnly, props.errorMessage, props.showLegend, props.showZoom, props.labels],
    () => { untrack(() => controller?.sync()) },
  )
  return <section aria-label={props.label} {...rest} ref={node => { root = node; untrack(() => props.ref?.(node)) }} class={['seat-map', props.class]} />
}
