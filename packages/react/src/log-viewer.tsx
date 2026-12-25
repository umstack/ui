import { useLayoutEffect, useRef, type HTMLAttributes, type Ref } from 'react'
import { cls, LogViewerController } from '@umstack/core'
import type { LogViewerOptions } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/log-viewer'

export type { LogEntry, LogLevel, LogViewerLabels } from '@umstack/core'

export interface LogViewerProps extends LogViewerOptions, Omit<HTMLAttributes<HTMLElement>, keyof LogViewerOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLElement>
}

export function LogViewer(props: LogViewerProps) {
  const {
    entries, text, label, levels, defaultLevels, onLevelsChange, query, defaultQuery, onQueryChange,
    follow, defaultFollow, onFollowChange, showLineNumbers, showTimestamps, wrapLines, hideCopyButton, onCopy, labels,
    className, ref, ...rest
  } = props
  const root = useRef<HTMLElement>(null)
  const latest = useRef(props)
  const controller = useRef<LogViewerController>(undefined)
  const mergedRef = useMergedRef(root, ref)

  useLayoutEffect(() => {
    latest.current = props
    controller.current?.sync()
  })
  useLayoutEffect(() => {
    const current = controller.current ??= new LogViewerController(root.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [])

  return <section aria-label={label} {...rest} ref={mergedRef} className={cls('log-viewer', className)} />
}
