import { useLayoutEffect, useRef, type HTMLAttributes, type Ref } from 'react'
import { cls, CodeBlockController } from '@umstack/core'
import type { CodeBlockOptions } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/code-block'

export type { CodeBlockLabels } from '@umstack/core'

export interface CodeBlockProps extends CodeBlockOptions, Omit<HTMLAttributes<HTMLElement>, keyof CodeBlockOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLElement>
}

export function CodeBlock(props: CodeBlockProps) {
  const {
    code, language, title, label, showLineNumbers, startLine, markedLines, wrapLines, hideCopyButton, onCopy, labels,
    className, ref, ...rest
  } = props
  const root = useRef<HTMLElement>(null)
  const latest = useRef(props)
  const controller = useRef<CodeBlockController>(undefined)
  const mergedRef = useMergedRef(root, ref)

  useLayoutEffect(() => {
    latest.current = props
    controller.current?.sync()
  })
  useLayoutEffect(() => {
    const current = controller.current ??= new CodeBlockController(root.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [])

  return <section aria-label={label} {...rest} ref={mergedRef} className={cls('code-block', className)} />
}
