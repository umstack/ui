import '@umstack/core/css/watermark'
import { useEffect, useLayoutEffect, useRef, type CSSProperties, type HTMLAttributes, type ReactNode, type Ref } from 'react'
import { buildWatermarkTile, cls, observeWatermarkProtection, type WatermarkOptions } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'

export type { WatermarkOptions, WatermarkTile } from '@umstack/core'

export interface WatermarkProps
  extends WatermarkOptions,
    Omit<HTMLAttributes<HTMLDivElement>, keyof WatermarkOptions> {
  children?: ReactNode
  ref?: Ref<HTMLDivElement>
}

const useIsomorphicLayoutEffect = typeof document !== 'undefined' ? useLayoutEffect : useEffect

export function Watermark(props: WatermarkProps) {
  const {
    text, rotate, gap, offset, fontSize, fontWeight, fontFamily, color, opacity,
    zIndex, fullPage, protect, children, className, ref, ...rest
  } = props
  const hostRef = useRef<HTMLDivElement>(null)
  const overlayRef = useRef<HTMLDivElement>(null)
  const mergedRef = useMergedRef(hostRef, ref)

  const tile = buildWatermarkTile({
    text, rotate, gap, offset, fontSize, fontWeight, fontFamily, color, opacity, zIndex, fullPage, protect,
  })

  const styles = useRef(tile.styleVars)

  // Before the observer reports the framework's own changes.
  useIsomorphicLayoutEffect(() => { styles.current = tile.styleVars })
  useIsomorphicLayoutEffect(() => {
    if (!protect || tile.isEmpty) return
    return observeWatermarkProtection(hostRef.current!, () => overlayRef.current, () => styles.current)
  }, [protect, tile.isEmpty])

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
          ref={overlayRef}
          className="watermark-overlay"
          aria-hidden="true"
          style={tile.styleVars as CSSProperties}
        />
      )}
    </div>
  )
}
