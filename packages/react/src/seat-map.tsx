import { useEffect, useLayoutEffect, useRef, type HTMLAttributes, type Ref } from 'react'
import { cls, SeatMapController } from '@umstack/core'
import type { SeatMapOptions } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'
import { useServerView } from './server-view.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/seat-map'

export type { SeatMapItem, SeatMapLabels, SeatMapMode, SeatMapOptions, SeatMapSelectionMode, SeatMapZone, SeatStatus } from '@umstack/core'

export interface SeatMapProps extends SeatMapOptions, Omit<HTMLAttributes<HTMLElement>, keyof SeatMapOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLElement>
}

const useIsomorphicLayoutEffect = typeof document !== 'undefined' ? useLayoutEffect : useEffect

export function SeatMap(props: SeatMapProps) {
  const {
    items, zones, mode, label, stageLabel, selectionMode, selectedIds, defaultSelectedIds,
    maxSelected, name, required, disabled, readOnly, errorMessage, showLegend, showZoom,
    labels, i18n, onSelectionChange, onItemAction,
    className, ref, ...rest
  } = props
  const contextI18n = useI18n()
  const options = { ...props, i18n: props.i18n ?? contextI18n }
  const root = useRef<HTMLElement>(null)
  const latest = useRef(options)
  const controller = useRef<SeatMapController>(undefined)
  const mergedRef = useMergedRef(root, ref)

  useIsomorphicLayoutEffect(() => {
    latest.current = options
    controller.current?.sync()
  })
  useIsomorphicLayoutEffect(() => {
    const current = controller.current ??= new SeatMapController(root.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [])

  const server = useServerView(() => new SeatMapController(null, () => options))
  return <section {...server} aria-label={label} {...rest} ref={mergedRef} className={cls('seat-map', className)} />
}
