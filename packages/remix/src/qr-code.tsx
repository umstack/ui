import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, QrCodeController } from '@umstack/core'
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

  return () => {
    const { id, class: className, mix } = handle.props
    handle.queueTask(() => controller?.sync())
    return <figure id={id} class={cls('qr-code', className)} mix={[bind, mix]} />
  }
}
