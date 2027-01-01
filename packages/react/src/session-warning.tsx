import { useLayoutEffect, useRef, type Ref } from 'react'
import { SessionWarningController } from '@umstack/core'
import type { SessionWarningOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/alert-dialog'
import '@umstack/core/css/session-warning'

export type { SessionWarningOptions } from '@umstack/core'

export interface SessionWarningProps extends SessionWarningOptions {
  className?: string
  ref?: Ref<HTMLDivElement>
}

export function SessionWarning(props: SessionWarningProps) {
  const { className, ref } = props
  const root = useRef<HTMLDivElement>(null)
  const contextI18n = useI18n()
  const options = { ...props, i18n: props.i18n ?? contextI18n }
  const latest = useRef(options)
  const controller = useRef<SessionWarningController | undefined>(undefined)
  const mergedRef = useMergedRef(root, ref)

  useLayoutEffect(() => {
    latest.current = options
    controller.current?.sync()
  })
  useLayoutEffect(() => {
    const current = controller.current ??= new SessionWarningController(root.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [])

  return <div ref={mergedRef} className={className} data-session-warning-root="" />
}
