import '@umstack/core/css/sticky-section'
import { useEffect, useRef, type CSSProperties, type HTMLAttributes, type ReactNode, type Ref } from 'react'
import {
  StickySectionController,
  cls,
  stickySectionScrolls,
  stickySectionStyle,
  type StickySectionOptions,
} from '@umstack/core'
import { useMergedRef } from './merge-refs.js'

export type { StickySectionOptions } from '@umstack/core'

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

export interface StickySectionProps extends StickySectionOptions, HTMLAttributes<HTMLElement> {
  header?: ReactNode
  footer?: ReactNode
  children?: ReactNode
  ref?: Ref<HTMLElement>
}

export function StickySection({
  label,
  maxHeight,
  scrollMargin,
  headerOffset,
  footerOffset,
  bordered,
  header,
  footer,
  className,
  style,
  children,
  ref,
  ...rest
}: StickySectionProps) {
  const internalRef = useRef<HTMLElement | null>(null)
  const mergedRef = useMergedRef(internalRef, ref)

  useEffect(() => {
    const el = internalRef.current
    if (!el) return
    const controller = new StickySectionController()
    controller.connect(el)
    return () => controller.disconnect()
  }, [])

  const vars = stickySectionStyle({ maxHeight, scrollMargin, headerOffset, footerOffset })

  return (
    <section
      ref={mergedRef}
      {...rest}
      className={cls('sticky-section', className)}
      aria-label={label ?? rest['aria-label']}
      data-scrollable={stickySectionScrolls({ maxHeight }) ? '' : undefined}
      data-bordered={bordered ? '' : undefined}
      style={mergeCustomProperties(vars, style)}
    >
      {header !== undefined && header !== null && (
        <header className="sticky-section-header">{header}</header>
      )}
      <div className="sticky-section-body">{children}</div>
      {footer !== undefined && footer !== null && (
        <footer className="sticky-section-footer">{footer}</footer>
      )}
    </section>
  )
}
