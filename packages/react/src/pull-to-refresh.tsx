import { useLayoutEffect, useRef, type ReactNode, type Ref } from 'react'
import { cls, PullToRefreshController } from '@umstack/core'
import type { PullToRefreshOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/pull-to-refresh'

export type { PullToRefreshOptions, PullToRefreshState } from '@umstack/core'

export interface PullToRefreshProps extends PullToRefreshOptions {
  className?: string
  children?: ReactNode
  ref?: Ref<HTMLDivElement>
}

export function PullToRefresh(props: PullToRefreshProps) {
  const { className, children, ref } = props
  const root = useRef<HTMLDivElement>(null)
  const contextI18n = useI18n()
  const options = { ...props, i18n: props.i18n ?? contextI18n }
  const latest = useRef(options)
  const controller = useRef<PullToRefreshController | undefined>(undefined)
  const mergedRef = useMergedRef(root, ref)

  useLayoutEffect(() => {
    latest.current = options
    controller.current?.sync()
  })
  useLayoutEffect(() => {
    const current = controller.current ??= new PullToRefreshController(root.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [])

  return (
    <div ref={mergedRef} className={cls('pull-to-refresh', className)}>
      <div className="pull-to-refresh-content">{children}</div>
    </div>
  )
}
