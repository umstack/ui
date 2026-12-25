import { useLayoutEffect, useRef, type HTMLAttributes, type Ref } from 'react'
import { cls, FormulaViewerController } from '@umstack/core'
import type { FormulaViewerOptions } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/formula-viewer'

export type { FormulaDisplay, FormulaViewerLabels } from '@umstack/core'

export interface FormulaViewerProps extends FormulaViewerOptions, Omit<HTMLAttributes<HTMLSpanElement>, keyof FormulaViewerOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLSpanElement>
}

export function FormulaViewer(props: FormulaViewerProps) {
  const {
    formula, display, label, showCopyButton, showSourceToggle, maxLength, onCopy, labels,
    className, ref, ...rest
  } = props
  const root = useRef<HTMLSpanElement>(null)
  const latest = useRef(props)
  const controller = useRef<FormulaViewerController>(undefined)
  const mergedRef = useMergedRef(root, ref)

  useLayoutEffect(() => {
    latest.current = props
    controller.current?.sync()
  })
  useLayoutEffect(() => {
    const current = controller.current ??= new FormulaViewerController(root.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [])

  return <span aria-label={label} {...rest} ref={mergedRef} className={cls('formula-viewer', className)} />
}
