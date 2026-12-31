import { omit } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { CodeBlockController } from '@umstack/core'
import type { CodeBlockOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/code-block'

export type { CodeBlockLabels } from '@umstack/core'

export interface CodeBlockProps extends CodeBlockOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof CodeBlockOptions | 'children' | 'ref'> {
  ref?: (element: HTMLElement) => void
}

export function CodeBlock(props: CodeBlockProps) {
  const rest = omit(props, 'code', 'language', 'title', 'label', 'showLineNumbers', 'startLine', 'markedLines',
    'wrapLines', 'hideCopyButton', 'onCopy', 'labels', 'i18n', 'class', 'ref')
  const view = useView(
    props,
    () => [props.code, props.language, props.title, props.label, props.showLineNumbers, props.startLine, props.markedLines, props.wrapLines, props.hideCopyButton, props.labels],
    CodeBlockController,
  )

  return (
    <section
      aria-label={props.label}
      {...rest}
      {...view.attributes}
      ref={view.ref}
      class={['code-block', props.class]}
    >
      {view.children()}
    </section>
  )
}
