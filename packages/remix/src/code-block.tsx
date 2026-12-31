import type { Handle, MixValue } from '@remix-run/component'
import { cls, CodeBlockController } from '@umstack/core'
import type { CodeBlockOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/code-block'

export type { CodeBlockLabels } from '@umstack/core'

export interface CodeBlockProps extends CodeBlockOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

export function CodeBlock(handle: Handle<CodeBlockProps>) {
  const render = useView(handle, CodeBlockController)

  return () => {
    const { id, label, class: className, mix } = handle.props
    const { attributes, content, bind } = render()
    return <section id={id} class={cls('code-block', className)} aria-label={label} {...attributes} mix={[bind, mix]}>{content}</section>
  }
}
