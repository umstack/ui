import { useLayoutEffect, useRef, type HTMLAttributes, type Ref } from 'react'
import { cls, MarkdownViewerController } from '@umstack/core'
import type { MarkdownViewerOptions } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/markdown-viewer'

export type { MarkdownViewerLabels } from '@umstack/core'

export interface MarkdownViewerProps extends MarkdownViewerOptions, Omit<HTMLAttributes<HTMLElement>, keyof MarkdownViewerOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLElement>
}

export function MarkdownViewer(props: MarkdownViewerProps) {
  const {
    content, label, headingOffset, openLinksInNewTab, allowImages, allowMailto, allowTel, maxLength, labels,
    className, ref, ...rest
  } = props
  const root = useRef<HTMLElement>(null)
  const latest = useRef(props)
  const controller = useRef<MarkdownViewerController>(undefined)
  const mergedRef = useMergedRef(root, ref)

  useLayoutEffect(() => {
    latest.current = props
    controller.current?.sync()
  })
  useLayoutEffect(() => {
    const current = controller.current ??= new MarkdownViewerController(root.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [])

  return <article aria-label={label} {...rest} ref={mergedRef} className={cls('markdown-viewer', className)} />
}
