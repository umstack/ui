import { createEffect, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { CodeBlockController } from '@umstack/core'
import type { CodeBlockOptions } from '@umstack/core'
import '@umstack/core/css/code-block'

export type { CodeBlockLabels } from '@umstack/core'

export interface CodeBlockProps extends CodeBlockOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof CodeBlockOptions | 'children' | 'ref'> {
  ref?: (element: HTMLElement) => void
}

export function CodeBlock(props: CodeBlockProps) {
  const rest = omit(props, 'code', 'language', 'title', 'label', 'showLineNumbers', 'startLine', 'markedLines',
    'wrapLines', 'hideCopyButton', 'onCopy', 'labels', 'class', 'ref')
  let root!: HTMLElement
  let controller: CodeBlockController | undefined
  onSettled(() => {
    const current = controller = new CodeBlockController(root, () => props)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.code, props.language, props.title, props.label, props.showLineNumbers, props.startLine, props.markedLines, props.wrapLines, props.hideCopyButton, props.labels],
    () => { untrack(() => controller?.sync()) },
  )

  return (
    <section
      aria-label={props.label}
      {...rest}
      ref={node => { root = node; untrack(() => props.ref?.(node)) }}
      class={['code-block', props.class]}
    />
  )
}
