import '@umstack/core/css/auto-hide-header'
import { useEffect, useRef, type HTMLAttributes, type ReactNode, type Ref } from 'react'
import {
  AutoHideHeaderController,
  cls,
  type AutoHideHeaderOptions,
} from '@umstack/core'
import { useMergedRef } from './merge-refs.js'

export type { AutoHideHeaderOptions, AutoHideScrollTarget } from '@umstack/core'

export interface AutoHideHeaderProps extends AutoHideHeaderOptions, HTMLAttributes<HTMLElement> {
  children?: ReactNode
  ref?: Ref<HTMLElement>
}

export function AutoHideHeader({
  threshold,
  delta,
  scrollTarget,
  disabled,
  bordered,
  blurred,
  onHiddenChange,
  className,
  children,
  ref,
  ...rest
}: AutoHideHeaderProps) {
  const internalRef = useRef<HTMLElement | null>(null)
  const mergedRef = useMergedRef(internalRef, ref)

  const latest = useRef<AutoHideHeaderOptions>({
    threshold, delta, scrollTarget, disabled, bordered, blurred, onHiddenChange,
  })
  latest.current = { threshold, delta, scrollTarget, disabled, bordered, blurred, onHiddenChange }

  const controllerRef = useRef<AutoHideHeaderController | null>(null)

  useEffect(() => {
    const el = internalRef.current
    if (!el) return
    const controller = new AutoHideHeaderController(() => latest.current)
    controllerRef.current = controller
    controller.connect(el)
    return () => {
      controller.disconnect()
      controllerRef.current = null
    }
  }, [])

  useEffect(() => {
    controllerRef.current?.sync()
  }, [threshold, delta, scrollTarget, disabled])

  return (
    <header
      ref={mergedRef}
      {...rest}
      className={cls('auto-hide-header', className)}
      data-bordered={bordered ? '' : undefined}
      data-blurred={blurred ? '' : undefined}
    >
      {children}
    </header>
  )
}
