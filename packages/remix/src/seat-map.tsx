import type { Handle, MixValue } from '@remix-run/component'
import { cls, SeatMapController } from '@umstack/core'
import type { SeatMapOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/seat-map'

export type { SeatMapItem, SeatMapLabels, SeatMapMode, SeatMapOptions, SeatMapSelectionMode, SeatMapZone, SeatStatus } from '@umstack/core'

export interface SeatMapProps extends SeatMapOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

export function SeatMap(handle: Handle<SeatMapProps>) {
  const render = useView(handle, SeatMapController)

  return () => {
    const { id, label, class: className, mix } = handle.props
    const { attributes, content, bind } = render()
    return <section id={id} class={cls('seat-map', className)} aria-label={label} {...attributes} mix={[bind, mix]}>{content}</section>
  }
}
