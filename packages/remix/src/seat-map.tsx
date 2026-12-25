import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, SeatMapController } from '@umstack/core'
import type { SeatMapOptions } from '@umstack/core'
import { serverViewProps } from './server-view.js'
import '@umstack/core/css/seat-map'

export type { SeatMapItem, SeatMapLabels, SeatMapMode, SeatMapOptions, SeatMapSelectionMode, SeatMapZone, SeatStatus } from '@umstack/core'

export interface SeatMapProps extends SeatMapOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

export function SeatMap(handle: Handle<SeatMapProps>) {
  let controller: SeatMapController | undefined
  const server = serverViewProps(new SeatMapController(null, () => handle.props))
  const bind = ref((node: HTMLElement, signal: AbortSignal) => {
    const current = controller = new SeatMapController(node, () => handle.props)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })

  return () => {
    const { id, label, class: className, mix } = handle.props
    handle.queueTask(() => controller?.sync())
    return <section {...server} id={id} class={cls('seat-map', className)} aria-label={label} mix={[bind, mix]} />
  }
}
