import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, CodeBlockController, codeBlockView } from '@umstack/core'
import type { CodeBlockOptions } from '@umstack/core'
import { ViewContent } from './view-content.js'
import '@umstack/core/css/code-block'

export type { CodeBlockLabels } from '@umstack/core'

export interface CodeBlockProps extends CodeBlockOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

export function CodeBlock(handle: Handle<CodeBlockProps>) {
  const view = codeBlockView(handle.props)
  let controller: CodeBlockController | undefined
  const bind = ref((node: HTMLElement, signal: AbortSignal) => {
    const current = controller = new CodeBlockController(node, () => handle.props)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })

  return () => {
    const { id, label, class: className, mix } = handle.props
    handle.queueTask(() => controller?.sync())
    return (
      <section id={id} class={cls('code-block', className)} aria-label={label} {...view.attributes} mix={[bind, mix]}>
        <ViewContent nodes={view.children} />
      </section>
    )
  }
}
