import '@umstack/core/css/container-visibility'
import { useLayoutEffect, useRef, useState, type HTMLAttributes, type ReactNode, type Ref } from 'react'
import {
  cls,
  observeContainerVisibility,
  usesCustomContainerRange,
  type ContainerVisibilityOptions,
} from '@umstack/core'
import { useMergedRef } from './merge-refs.js'

export type { ContainerBreakpoint, ContainerVisibilityMode, ContainerVisibilityOptions } from '@umstack/core'

export interface ContainerVisibilityProps extends ContainerVisibilityOptions, HTMLAttributes<HTMLDivElement> {
  children?: ReactNode
  ref?: Ref<HTMLDivElement>
}

export function ContainerVisibility({
  above,
  below,
  minWidth,
  maxWidth,
  mode = 'show',
  defaultVisible = true,
  onVisibilityChange,
  className,
  children,
  ref,
  ...rest
}: ContainerVisibilityProps) {
  const internalRef = useRef<HTMLDivElement | null>(null)
  const mergedRef = useMergedRef(internalRef, ref)
  const custom = usesCustomContainerRange({ minWidth, maxWidth })
  const [visible, setVisible] = useState(defaultVisible)

  const latest = useRef<ContainerVisibilityOptions>({
    above, below, minWidth, maxWidth, mode, defaultVisible, onVisibilityChange,
  })
  latest.current = { above, below, minWidth, maxWidth, mode, defaultVisible, onVisibilityChange }

  useLayoutEffect(() => {
    const el = internalRef.current
    if (!el) return
    return observeContainerVisibility(el, () => latest.current, next => setVisible(next))
  }, [above, below, minWidth, maxWidth, mode])

  return (
    <div
      ref={mergedRef}
      {...rest}
      className={cls('container-visibility', className)}
      data-above={above}
      data-below={below}
      data-mode={mode === 'hide' ? 'hide' : undefined}
      data-custom-range={custom ? '' : undefined}
      data-visible={visible ? 'true' : 'false'}
    >
      <div className="container-visibility-content" hidden={custom ? !visible : undefined}>
        {children}
      </div>
    </div>
  )
}
