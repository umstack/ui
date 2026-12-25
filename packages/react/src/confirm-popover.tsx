import { useLayoutEffect, useRef, type ReactNode, type Ref } from 'react'
import { cls, ConfirmPopoverController } from '@umstack/core'
import type { ConfirmPopoverOptions } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/popover'
import '@umstack/core/css/confirm-popover'

export type { ConfirmPopoverOptions } from '@umstack/core'

export interface ConfirmPopoverProps extends ConfirmPopoverOptions {
  className?: string
  children?: ReactNode
  ref?: Ref<HTMLDivElement>
}

export function ConfirmPopover(props: ConfirmPopoverProps) {
  const { className, children, ref } = props
  const root = useRef<HTMLDivElement>(null)
  const latest = useRef(props)
  const controller = useRef<ConfirmPopoverController | undefined>(undefined)
  const mergedRef = useMergedRef(root, ref)

  useLayoutEffect(() => {
    latest.current = props
    controller.current?.sync()
  })
  useLayoutEffect(() => {
    const current = controller.current ??= new ConfirmPopoverController(root.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [])

  return (
    <div ref={mergedRef} className={cls('confirm-popover-root', className)}>
      <span className="confirm-popover-trigger">{children}</span>
    </div>
  )
}
