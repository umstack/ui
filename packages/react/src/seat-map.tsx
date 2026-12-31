import type { HTMLAttributes, Ref } from 'react'
import { cls, SeatMapController } from '@umstack/core'
import type { SeatMapOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/seat-map'

export type { SeatMapItem, SeatMapLabels, SeatMapMode, SeatMapOptions, SeatMapSelectionMode, SeatMapZone, SeatStatus } from '@umstack/core'

export interface SeatMapProps extends SeatMapOptions, Omit<HTMLAttributes<HTMLElement>, keyof SeatMapOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLElement>
}

export function SeatMap(props: SeatMapProps) {
  const {
    items, zones, mode, label, stageLabel, selectionMode, selectedIds, defaultSelectedIds,
    maxSelected, name, required, disabled, readOnly, errorMessage, showLegend, showZoom,
    labels, i18n, onSelectionChange, onItemAction,
    className, ref, ...rest
  } = props
  const view = useView(props, ref, SeatMapController)

  return <section aria-label={label} {...rest} {...view} className={cls('seat-map', className)} />
}
