import '@umstack/core/css/watermark'
import { createEffect, createMemo, omit, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { buildWatermarkTile, observeWatermarkProtection, type WatermarkOptions } from '@umstack/core'

export type { WatermarkOptions, WatermarkTile } from '@umstack/core'

export interface WatermarkProps
  extends WatermarkOptions,
    Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof WatermarkOptions | 'ref'> {
  children?: JSX.Element
  ref?: (element: HTMLDivElement) => void
}

export function Watermark(props: WatermarkProps) {
  const rest = omit(
    props,
    'text', 'rotate', 'gap', 'offset', 'fontSize', 'fontWeight', 'fontFamily',
    'color', 'opacity', 'zIndex', 'fullPage', 'protect', 'children', 'class', 'ref',
  )
  let host!: HTMLDivElement
  let overlay: HTMLDivElement | null = null
  const tile = createMemo(() => buildWatermarkTile(props))

  const watched = createMemo(() => !!props.protect && !tile().isEmpty)
  createEffect(watched, active => {
    if (!active) return
    return observeWatermarkProtection(host, () => overlay, () => untrack(() => tile().styleVars))
  })

  return (
    <div
      {...rest}
      ref={node => { host = node; untrack(() => props.ref?.(node)) }}
      class={['watermark', props.class]}
      data-full-page={props.fullPage ? '' : undefined}
    >
      <div class="watermark-content">{props.children}</div>
      {!tile().isEmpty && (
        <div
          ref={node => { overlay = node }}
          class="watermark-overlay"
          aria-hidden="true"
          style={tile().styleVars}
        />
      )}
    </div>
  )
}
