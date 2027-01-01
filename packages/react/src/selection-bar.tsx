import { useLayoutEffect, useRef, type ReactNode, type Ref } from 'react'
import { cls, SelectionBarController } from '@umstack/core'
import type { SelectionBarOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/selection-bar'

export type { SelectionBarAction, SelectionBarOptions } from '@umstack/core'

export interface SelectionBarProps extends SelectionBarOptions {
  className?: string
  children?: ReactNode
  ref?: Ref<HTMLDivElement>
}

export function SelectionBar(props: SelectionBarProps) {
  const { className, children, ref } = props
  const root = useRef<HTMLDivElement>(null)
  const contextI18n = useI18n()
  const options = { ...props, i18n: props.i18n ?? contextI18n }
  const latest = useRef(options)
  const controller = useRef<SelectionBarController | undefined>(undefined)
  const mergedRef = useMergedRef(root, ref)

  useLayoutEffect(() => {
    latest.current = options
    controller.current?.sync()
  })
  useLayoutEffect(() => {
    const current = controller.current ??= new SelectionBarController(root.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [])

  return (
    <div ref={mergedRef} className={cls('selection-bar', className)} hidden>
      {children != null && <div className="selection-bar-slot">{children}</div>}
    </div>
  )
}
