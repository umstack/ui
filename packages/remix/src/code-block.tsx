import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, CodeBlockController, codeBlockView } from '@umstack/core'
import type { CodeBlockOptions } from '@umstack/core'
import { ViewContent } from './view-content.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/code-block'

export type { CodeBlockLabels } from '@umstack/core'

export interface CodeBlockProps extends CodeBlockOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

export function CodeBlock(handle: Handle<CodeBlockProps>) {
  const contextI18n = useI18n(handle)
  const options = () => ({ ...handle.props, i18n: handle.props.i18n ?? contextI18n() })
  const view = codeBlockView(options())
  let controller: CodeBlockController | undefined
  const bind = ref((node: HTMLElement, signal: AbortSignal) => {
    const current = controller = new CodeBlockController(node, options)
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
