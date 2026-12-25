import '@umstack/core/css/watermark'
import { useEffect, useRef, useState, type CSSProperties, type HTMLAttributes, type ReactNode, type Ref } from 'react'
import { buildWatermarkTile, cls, observeWatermarkProtection, type WatermarkOptions } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'

export type { WatermarkOptions, WatermarkTile } from '@umstack/core'

export interface WatermarkProps
  extends WatermarkOptions,
    Omit<HTMLAttributes<HTMLDivElement>, keyof WatermarkOptions> {
  children?: ReactNode
  ref?: Ref<HTMLDivElement>
}

export function Watermark(props: WatermarkProps) {
  const {
    text, rotate, gap, offset, fontSize, fontWeight, fontFamily, color, opacity,
    zIndex, fullPage, protect, children, className, ref, ...rest
  } = props
  const hostRef = useRef<HTMLDivElement>(null)
  const overlayRef = useRef<HTMLDivElement>(null)
  const mergedRef = useMergedRef(hostRef, ref)
  const [version, setVersion] = useState(0)

  const tile = buildWatermarkTile({
    text, rotate, gap, offset, fontSize, fontWeight, fontFamily, color, opacity, zIndex, fullPage, protect,
  })

  useEffect(() => {
    if (!protect || tile.isEmpty || !hostRef.current) return
    return observeWatermarkProtection(hostRef.current, () => overlayRef.current, () => setVersion(v => v + 1))
  }, [protect, tile.isEmpty, version])

  return (
    <div
      {...rest}
      ref={mergedRef}
      className={cls('watermark', className)}
      data-full-page={fullPage ? '' : undefined}
    >
      <div className="watermark-content">{children}</div>
      {!tile.isEmpty && (
        <div
          key={version}
          ref={overlayRef}
          className="watermark-overlay"
          aria-hidden="true"
          style={tile.styleVars as CSSProperties}
        />
      )}
    </div>
  )
}
