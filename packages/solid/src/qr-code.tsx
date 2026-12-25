import { createEffect, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { QrCodeController } from '@umstack/core'
import type { QrCodeOptions } from '@umstack/core'
import '@umstack/core/css/qr-code'

export type { QrCodeEncoded, QrCodeError, QrCodeLabels, QrCodeLevel, QrCodeResult } from '@umstack/core'

export interface QrCodeProps extends QrCodeOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof QrCodeOptions | 'children' | 'ref'> {
  ref?: (element: HTMLElement) => void
}

export function QrCode(props: QrCodeProps) {
  const rest = omit(props, 'value', 'level', 'size', 'quietZone', 'label', 'caption', 'showDownload', 'downloadName', 'onDownload', 'labels', 'class', 'ref')
  let root!: HTMLElement
  let controller: QrCodeController | undefined
  onSettled(() => {
    const current = controller = new QrCodeController(root, () => props)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.value, props.level, props.size, props.quietZone, props.label, props.caption, props.showDownload, props.downloadName, props.labels],
    () => { untrack(() => controller?.sync()) },
  )

  return (
    <figure
      {...rest}
      ref={node => { root = node; untrack(() => props.ref?.(node)) }}
      class={['qr-code', props.class]}
    />
  )
}
