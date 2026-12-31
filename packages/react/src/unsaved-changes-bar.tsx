import { useLayoutEffect, useRef, type Ref } from 'react'
import { cls, UnsavedChangesBarController } from '@umstack/core'
import type { UnsavedChangesBarOptions } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/unsaved-changes-bar'

export type { UnsavedChangesBarOptions } from '@umstack/core'

export interface UnsavedChangesBarProps extends UnsavedChangesBarOptions {
  className?: string
  ref?: Ref<HTMLDivElement>
}

export function UnsavedChangesBar(props: UnsavedChangesBarProps) {
  const { className, ref } = props
  const root = useRef<HTMLDivElement>(null)
  const latest = useRef(props)
  const controller = useRef<UnsavedChangesBarController | undefined>(undefined)
  const mergedRef = useMergedRef(root, ref)

  useLayoutEffect(() => {
    latest.current = props
    controller.current?.sync()
  })
  useLayoutEffect(() => {
    const current = controller.current ??= new UnsavedChangesBarController(root.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [])

  return <div ref={mergedRef} className={cls('unsaved-changes-bar', className)} hidden />
}
