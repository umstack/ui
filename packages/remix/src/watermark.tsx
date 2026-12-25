import '@umstack/core/css/watermark'
import { ref } from '@remix-run/component'
import type { Handle, MixValue, RemixNode } from '@remix-run/component'
import { buildWatermarkTile, cls, observeWatermarkProtection, type WatermarkOptions } from '@umstack/core'

export type { WatermarkOptions, WatermarkTile } from '@umstack/core'

export interface WatermarkProps extends WatermarkOptions {
  id?: string
  children?: RemixNode
  class?: string
  mix?: MixValue<HTMLDivElement>
}

export function Watermark(handle: Handle<WatermarkProps>) {
  let hostEl: HTMLDivElement | undefined
  let overlayEl: HTMLDivElement | undefined
  let styles = buildWatermarkTile(handle.props).styleVars
  let stopProtection: (() => void) | undefined

  const syncProtection = (wanted: boolean) => {
    if (wanted === Boolean(stopProtection)) return
    stopProtection?.()
    stopProtection = wanted && hostEl
      ? observeWatermarkProtection(hostEl, () => overlayEl, () => styles)
      : undefined
  }

  const bindHost = ref((node: HTMLDivElement, signal: AbortSignal) => {
    hostEl = node
    signal.addEventListener('abort', () => {
      syncProtection(false)
      hostEl = undefined
    }, { once: true })
  })

  const bindOverlay = ref((node: HTMLDivElement, signal: AbortSignal) => {
    overlayEl = node
    signal.addEventListener('abort', () => { overlayEl = undefined }, { once: true })
  })

  return () => {
    const { id, fullPage, protect, children, class: className, mix } = handle.props
    const tile = buildWatermarkTile(handle.props)
    styles = tile.styleVars
    const styleStr = Object.entries(tile.styleVars).map(([k, v]) => `${k}: ${v}`).join('; ')
    handle.queueTask(() => syncProtection(Boolean(protect && !tile.isEmpty && hostEl)))

    return (
      <div
        id={id}
        class={cls('watermark', className)}
        data-full-page={fullPage ? '' : undefined}
        mix={[bindHost, mix]}
      >
        <div class="watermark-content">{children}</div>
        {!tile.isEmpty && (
          <div
            class="watermark-overlay"
            aria-hidden="true"
            style={styleStr}
            mix={[bindOverlay]}
          />
        )}
      </div>
    )
  }
}
