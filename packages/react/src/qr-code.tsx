import { useLayoutEffect, useRef, useState, type HTMLAttributes, type Ref } from 'react'
import { cls, QrCodeController, qrCodeStyle, qrCodeView } from '@umstack/core'
import type { QrCodeOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/qr-code'

export type { QrCodeEncoded, QrCodeError, QrCodeLabels, QrCodeLevel, QrCodeResult } from '@umstack/core'

export interface QrCodeProps extends QrCodeOptions, Omit<HTMLAttributes<HTMLElement>, keyof QrCodeOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLElement>
}

export function QrCode(props: QrCodeProps) {
  const contextI18n = useI18n()
  const options = { ...props, i18n: props.i18n ?? contextI18n }
  const {
    value, level, size, quietZone, label, caption, showDownload, downloadName, onDownload, labels, i18n,
    className, style, ref, ...rest
  } = props
  const root = useRef<HTMLElement>(null)
  const latest = useRef(options)
  const controller = useRef<QrCodeController>(undefined)
  const mergedRef = useMergedRef(root, ref)

  useLayoutEffect(() => {
    latest.current = options
    controller.current?.sync()
  })
  useLayoutEffect(() => {
    const current = controller.current ??= new QrCodeController(root.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [])

  const view = qrCodeView(options)
  // The first render only, also on the server. After that the controller owns everything inside the root.
  const [content] = useState(() => (
    <>
      <div className="qr-code-frame">
        {view.path
          ? (
            <svg
              className="qr-code-svg"
              role="img"
              aria-label={view.label}
              width={view.size}
              height={view.size}
              viewBox={`0 0 ${view.modules} ${view.modules}`}
              shapeRendering="crispEdges"
            >
              <rect className="qr-code-bg" width={view.modules} height={view.modules} />
              <path className="qr-code-modules" d={view.path} />
            </svg>
          )
          : <p className="qr-code-message">{view.message}</p>}
      </div>
      {view.caption && <figcaption className="qr-code-caption">{view.caption}</figcaption>}
    </>
  ))

  return (
    <figure
      data-status={view.status}
      data-level={view.level}
      data-version={view.version}
      {...rest}
      ref={mergedRef}
      className={cls('qr-code', className)}
      style={{ ...qrCodeStyle(props), ...style }}
    >
      {content}
    </figure>
  )
}
