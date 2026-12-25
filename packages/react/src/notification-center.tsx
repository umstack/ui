import { useLayoutEffect, useRef, type Ref } from 'react'
import { cls, NotificationCenterController } from '@umstack/core'
import type { NotificationCenterOptions } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/popover'
import '@umstack/core/css/notification-center'

export type { NotificationCenterOptions, NotificationFilter, NotificationItem } from '@umstack/core'

export interface NotificationCenterProps extends NotificationCenterOptions {
  className?: string
  ref?: Ref<HTMLDivElement>
}

export function NotificationCenter(props: NotificationCenterProps) {
  const { className, ref } = props
  const root = useRef<HTMLDivElement>(null)
  const latest = useRef(props)
  const controller = useRef<NotificationCenterController | undefined>(undefined)
  const mergedRef = useMergedRef(root, ref)

  useLayoutEffect(() => {
    latest.current = props
    controller.current?.sync()
  })
  useLayoutEffect(() => {
    const current = controller.current ??= new NotificationCenterController(root.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [])

  return <div ref={mergedRef} className={cls('notification-center', className)} />
}
