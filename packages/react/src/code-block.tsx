import type { HTMLAttributes, Ref } from 'react'
import { cls, CodeBlockController, codeBlockView } from '@umstack/core'
import type { CodeBlockOptions } from '@umstack/core'
import { useView } from './use-view.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/code-block'

export type { CodeBlockLabels } from '@umstack/core'

export interface CodeBlockProps extends CodeBlockOptions, Omit<HTMLAttributes<HTMLElement>, keyof CodeBlockOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLElement>
}

export function CodeBlock(props: CodeBlockProps) {
  const {
    code, language, title, label, showLineNumbers, startLine, markedLines, wrapLines, hideCopyButton, onCopy, labels, i18n,
    className, ref, ...rest
  } = props
  const contextI18n = useI18n()
  const options = { ...props, i18n: props.i18n ?? contextI18n }
  const view = useView(options, ref, codeBlockView, CodeBlockController)

  return <section aria-label={label} {...rest} {...view} className={cls('code-block', className)} />
}
