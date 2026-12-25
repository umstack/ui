import { createEffect, merge, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { CodeBlockController, codeBlockView } from '@umstack/core'
import type { CodeBlockOptions } from '@umstack/core'
import { firstContent } from './view-content.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/code-block'

export type { CodeBlockLabels } from '@umstack/core'

export interface CodeBlockProps extends CodeBlockOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof CodeBlockOptions | 'children' | 'ref'> {
  ref?: (element: HTMLElement) => void
}

export function CodeBlock(props: CodeBlockProps) {
  const contextI18n = useI18n()
  const options = merge(props, { get i18n() { return props.i18n ?? contextI18n() } })
  const rest = omit(props, 'code', 'language', 'title', 'label', 'showLineNumbers', 'startLine', 'markedLines',
    'wrapLines', 'hideCopyButton', 'onCopy', 'labels', 'i18n', 'class', 'ref')
  let root!: HTMLElement
  let controller: CodeBlockController | undefined
  const first = untrack(() => firstContent(() => codeBlockView(options)))
  onSettled(() => {
    const current = controller = new CodeBlockController(root, () => options)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.code, props.language, props.title, props.label, props.showLineNumbers, props.startLine, props.markedLines, props.wrapLines, props.hideCopyButton, props.labels, options.i18n],
    () => { untrack(() => controller?.sync()) },
  )

  return (
    <section
      aria-label={props.label}
      {...rest}
      {...first.attributes}
      ref={node => { root = node; untrack(() => props.ref?.(node)) }}
      class={['code-block', props.class]}
    >
      {first.children()}
    </section>
  )
}
