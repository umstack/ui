import '@umstack/core/css/scroll-shadow'
import { cls } from './cls.js'
import { scrollShadowState } from '@umstack/core'
import type { Orientation, Size } from '@umstack/core'
import { useRef, useCallback, useEffect, useState, type ReactNode, type Ref } from 'react'
import { useMergedRef } from './merge-refs.js'

export interface ScrollShadowProps {
  size?: Size
  orientation?: Orientation
  hideScrollBar?: boolean
  className?: string
  children?: ReactNode
  ref?: Ref<HTMLDivElement>
}

export function ScrollShadow({
  size,
  orientation = 'vertical',
  hideScrollBar,
  className,
  children,
  ref,
}: ScrollShadowProps) {
  const innerRef = useRef<HTMLDivElement>(null)
  const [scroll, setScroll] = useState<string | undefined>(undefined)

  const updateScroll = useCallback(() => {
    const el = innerRef.current
    if (!el) return
    setScroll(scrollShadowState(el, orientation))
  }, [orientation])

  useEffect(() => {
    updateScroll()
  }, [updateScroll])

  const setInnerRef = useMergedRef(innerRef, ref)

  return (
    <div
      ref={setInnerRef}
      className={cls('scroll-shadow', className)}
      data-size={size}
      data-orientation={orientation}
      data-scroll={scroll}
      {...(hideScrollBar ? { 'data-hide-scrollbar': '' } : {})}
      onScroll={updateScroll}
    >
      {children}
    </div>
  )
}
