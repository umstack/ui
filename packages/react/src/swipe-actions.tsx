import { useLayoutEffect, useRef, type ReactNode, type Ref } from 'react'
import { cls, SwipeActionsController } from '@umstack/core'
import type { SwipeActionsOptions } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/popover'
import '@umstack/core/css/swipe-actions'

export type { SwipeActionItem, SwipeActionsOptions } from '@umstack/core'

export interface SwipeActionsProps extends SwipeActionsOptions {
  className?: string
  children?: ReactNode
  ref?: Ref<HTMLDivElement>
}

export function SwipeActions(props: SwipeActionsProps) {
  const { className, children, ref } = props
  const root = useRef<HTMLDivElement>(null)
  const latest = useRef(props)
  const controller = useRef<SwipeActionsController | undefined>(undefined)
  const mergedRef = useMergedRef(root, ref)

  useLayoutEffect(() => {
    latest.current = props
    controller.current?.sync()
  })
  useLayoutEffect(() => {
    const current = controller.current ??= new SwipeActionsController(root.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [])

  return (
    <div ref={mergedRef} className={cls('swipe-actions', className)}>
      <div className="swipe-actions-content">{children}</div>
    </div>
  )
}
