import { useLayoutEffect, useRef, type HTMLAttributes, type Ref } from 'react'
import { cls, DiffViewerController } from '@umstack/core'
import type { DiffViewerOptions } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/diff-viewer'

export type { DiffViewerLabels, DiffViewerResult, DiffViewerView } from '@umstack/core'

export interface DiffViewerProps extends DiffViewerOptions, Omit<HTMLAttributes<HTMLElement>, keyof DiffViewerOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLElement>
}

export function DiffViewer(props: DiffViewerProps) {
  const {
    oldText, newText, label, view, defaultView, onViewChange, onCompare, context, maxLength, hideViewSwitch, textLang, labels,
    className, ref, ...rest
  } = props
  const root = useRef<HTMLElement>(null)
  const latest = useRef(props)
  const controller = useRef<DiffViewerController>(undefined)
  const mergedRef = useMergedRef(root, ref)

  // Declared before the connection so that the first sync reads committed props.
  useLayoutEffect(() => {
    latest.current = props
    controller.current?.sync()
  })
  useLayoutEffect(() => {
    const current = controller.current ??= new DiffViewerController(root.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [])

  // The controller fills the element.
  return <section aria-label={label} {...rest} ref={mergedRef} className={cls('diff-viewer', className)} />
}
