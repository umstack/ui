import { useLayoutEffect, useRef, type HTMLAttributes, type Ref } from 'react'
import { cls, ExpandableTextController } from '@umstack/core'
import type { ExpandableTextOptions } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/expandable-text'

export type { ExpandableTextLabels } from '@umstack/core'

export interface ExpandableTextProps extends ExpandableTextOptions, Omit<HTMLAttributes<HTMLDivElement>, keyof ExpandableTextOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLDivElement>
}

export function ExpandableText(props: ExpandableTextProps) {
  const {
    text, lines, maxChars, expanded, defaultExpanded, onExpandedChange, label, labels,
    className, ref, ...rest
  } = props
  const root = useRef<HTMLDivElement>(null)
  const latest = useRef(props)
  const controller = useRef<ExpandableTextController>(undefined)
  const mergedRef = useMergedRef(root, ref)

  useLayoutEffect(() => {
    latest.current = props
    controller.current?.sync()
  })
  useLayoutEffect(() => {
    const current = controller.current ??= new ExpandableTextController(root.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [])

  return <div {...rest} ref={mergedRef} className={cls('expandable-text', className)} />
}
