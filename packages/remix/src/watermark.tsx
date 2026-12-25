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
  let hostEl: HTMLDivElement | null = null
  let overlayEl: HTMLDivElement | null = null
  let stopProtection: (() => void) | undefined

  const syncProtection = () => {
    stopProtection?.()
    stopProtection = undefined
    const tile = buildWatermarkTile(handle.props)
    if (handle.props.protect && !tile.isEmpty && hostEl) {
      stopProtection = observeWatermarkProtection(hostEl, () => overlayEl, () => handle.update())
    }
  }

  const bindHost = ref((node: HTMLDivElement, signal: AbortSignal) => {
    hostEl = node
    syncProtection()
    signal.addEventListener('abort', () => {
      stopProtection?.()
      stopProtection = undefined
      hostEl = null
    }, { once: true })
  })

  const bindOverlay = ref((node: HTMLDivElement, signal: AbortSignal) => {
    overlayEl = node
    signal.addEventListener('abort', () => { overlayEl = null }, { once: true })
  })

  return () => {
    const { id, fullPage, children, class: className, mix } = handle.props
    const tile = buildWatermarkTile(handle.props)
    const styleStr = Object.entries(tile.styleVars).map(([k, v]) => `${k}: ${v}`).join('; ')
    handle.queueTask(syncProtection)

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
