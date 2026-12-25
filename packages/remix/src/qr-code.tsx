import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, QrCodeController, qrCodeStyle, qrCodeView } from '@umstack/core'
import type { QrCodeOptions } from '@umstack/core'
import '@umstack/core/css/qr-code'

export type { QrCodeEncoded, QrCodeError, QrCodeLabels, QrCodeLevel, QrCodeResult } from '@umstack/core'

export interface QrCodeProps extends QrCodeOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

export function QrCode(handle: Handle<QrCodeProps>) {
  let controller: QrCodeController | undefined
  const bind = ref((node: HTMLElement, signal: AbortSignal) => {
    const current = controller = new QrCodeController(node, () => handle.props)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })

  // The first render only, also on the server. After that the controller owns everything inside the root.
  const initial = qrCodeView(handle.props)

  return () => {
    const { id, class: className, mix } = handle.props
    const view = qrCodeView(handle.props)
    handle.queueTask(() => controller?.sync())
    return (
      <figure
        id={id}
        class={cls('qr-code', className)}
        style={qrCodeStyle(handle.props)}
        data-status={view.status}
        data-level={view.level}
        data-version={view.version}
        mix={[bind, mix]}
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
}
