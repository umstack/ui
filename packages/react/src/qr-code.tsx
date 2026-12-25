import { useLayoutEffect, useRef, type HTMLAttributes, type Ref } from 'react'
import { cls, QrCodeController } from '@umstack/core'
import type { QrCodeOptions } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/qr-code'

export type { QrCodeEncoded, QrCodeError, QrCodeLabels, QrCodeLevel, QrCodeResult } from '@umstack/core'

export interface QrCodeProps extends QrCodeOptions, Omit<HTMLAttributes<HTMLElement>, keyof QrCodeOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLElement>
}

export function QrCode(props: QrCodeProps) {
  const {
    value, level, size, quietZone, label, caption, showDownload, downloadName, onDownload, labels,
    className, ref, ...rest
  } = props
  const root = useRef<HTMLElement>(null)
  const latest = useRef(props)
  const controller = useRef<QrCodeController>(undefined)
  const mergedRef = useMergedRef(root, ref)

  useLayoutEffect(() => {
    latest.current = props
    controller.current?.sync()
  })
  useLayoutEffect(() => {
    const current = controller.current ??= new QrCodeController(root.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [])

  return <figure {...rest} ref={mergedRef} className={cls('qr-code', className)} />
}
