import { createEffect, createMemo, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { QrCodeController, qrCodeStyle, qrCodeView } from '@umstack/core'
import type { QrCodeOptions } from '@umstack/core'
import '@umstack/core/css/qr-code'

export type { QrCodeEncoded, QrCodeError, QrCodeLabels, QrCodeLevel, QrCodeResult } from '@umstack/core'

export interface QrCodeProps extends QrCodeOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof QrCodeOptions | 'children' | 'ref' | 'style'> {
  style?: JSX.CSSProperties
  ref?: (element: HTMLElement) => void
}

export function QrCode(props: QrCodeProps) {
  const rest = omit(props, 'value', 'level', 'size', 'quietZone', 'label', 'caption', 'showDownload', 'downloadName', 'onDownload', 'labels', 'class', 'style', 'ref')
  // The first render only, also on the server. After that the controller owns everything inside the root.
  const initial = untrack(() => qrCodeView(props))
  const view = createMemo(() => qrCodeView(props))
  let root!: HTMLElement
  let controller: QrCodeController | undefined
  onSettled(() => {
    const current = controller = new QrCodeController(root, () => props)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.value, props.level, props.size, props.quietZone, props.label, props.caption, props.showDownload, props.downloadName, props.labels, props.style],
    () => { untrack(() => controller?.sync()) },
  )

  return (
    <figure
      data-status={view().status}
      data-level={view().level}
      data-version={view().version}
      style={{ ...qrCodeStyle(props), ...props.style }}
      {...rest}
      ref={node => { root = node; untrack(() => props.ref?.(node)) }}
      class={['qr-code', props.class]}
    >
      <div class="qr-code-frame">
        {initial.path
          ? (
            <svg
              class="qr-code-svg"
              role="img"
              aria-label={initial.label}
              width={initial.size}
              height={initial.size}
              viewBox={`0 0 ${initial.modules} ${initial.modules}`}
              shape-rendering="crispEdges"
            >
              <rect class="qr-code-bg" width={initial.modules} height={initial.modules} />
              <path class="qr-code-modules" d={initial.path} />
            </svg>
          )
          : <p class="qr-code-message">{initial.message}</p>}
      </div>
      {initial.caption && <figcaption class="qr-code-caption">{initial.caption}</figcaption>}
    </figure>
  )
}
