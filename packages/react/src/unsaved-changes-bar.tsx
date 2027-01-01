import { useLayoutEffect, useRef, type Ref } from 'react'
import { cls, UnsavedChangesBarController } from '@umstack/core'
import type { UnsavedChangesBarOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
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
  const contextI18n = useI18n()
  const options = { ...props, i18n: props.i18n ?? contextI18n }
  const latest = useRef(options)
  const controller = useRef<UnsavedChangesBarController | undefined>(undefined)
  const mergedRef = useMergedRef(root, ref)

  useLayoutEffect(() => {
    latest.current = options
    controller.current?.sync()
  })
  useLayoutEffect(() => {
    const current = controller.current ??= new UnsavedChangesBarController(root.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [])

  return <div ref={mergedRef} className={cls('unsaved-changes-bar', className)} hidden />
}
