import '@umstack/core/css/masonry'
import { useLayoutEffect, useRef, type CSSProperties, type HTMLAttributes, type ReactNode, type Ref } from 'react'
import { MasonryController, cls, masonryStyle, type MasonryOptions } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'

export type { MasonryOptions } from '@umstack/core'

function mergeCustomProperties(
  vars: Record<string, string | undefined>,
  style?: CSSProperties,
): CSSProperties | undefined {
  let custom: Record<string, string> | undefined
  for (const [key, value] of Object.entries(vars)) {
    if (value !== undefined) {
      custom ??= {}
      custom[key] = value
    }
  }
  if (!custom) return style
  return { ...custom, ...style } as CSSProperties
}

export interface MasonryProps extends MasonryOptions, HTMLAttributes<HTMLDivElement> {
  children?: ReactNode
  ref?: Ref<HTMLDivElement>
}

export function Masonry({
  columns,
  minItemWidth,
  gap,
  rowUnit = 1,
  className,
  style,
  children,
  ref,
  ...rest
}: MasonryProps) {
  const internalRef = useRef<HTMLDivElement | null>(null)
  const mergedRef = useMergedRef(internalRef, ref)
  const rowUnitRef = useRef(rowUnit)
  rowUnitRef.current = rowUnit

  const controllerRef = useRef<MasonryController | null>(null)

  useLayoutEffect(() => {
    const el = internalRef.current
    if (!el) return
    const controller = new MasonryController(() => rowUnitRef.current)
    controllerRef.current = controller
    controller.connect(el)
    return () => {
      controller.disconnect()
      controllerRef.current = null
    }
  }, [])

  useLayoutEffect(() => {
    controllerRef.current?.layout()
  }, [columns, minItemWidth, gap, rowUnit])

  const vars = masonryStyle({ columns, minItemWidth, gap })

  return (
    <div
      ref={mergedRef}
      {...rest}
      className={cls('masonry', className)}
      data-auto-fit={vars['--masonry-min'] !== undefined ? '' : undefined}
      style={mergeCustomProperties(vars, style)}
    >
      {children}
    </div>
  )
}
