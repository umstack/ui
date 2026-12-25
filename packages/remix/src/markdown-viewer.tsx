import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, MarkdownViewerController, markdownViewerView } from '@umstack/core'
import type { MarkdownViewerOptions } from '@umstack/core'
import { ViewContent } from './view-content.js'
import '@umstack/core/css/markdown-viewer'

export type { MarkdownViewerLabels } from '@umstack/core'

export interface MarkdownViewerProps extends MarkdownViewerOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

export function MarkdownViewer(handle: Handle<MarkdownViewerProps>) {
  const view = markdownViewerView(handle.props)
  let controller: MarkdownViewerController | undefined
  const bind = ref((node: HTMLElement, signal: AbortSignal) => {
    const current = controller = new MarkdownViewerController(node, () => handle.props)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })

  return () => {
    const { id, label, class: className, mix } = handle.props
    handle.queueTask(() => controller?.sync())
    return (
      <article id={id} class={cls('markdown-viewer', className)} aria-label={label} {...view.attributes} mix={[bind, mix]}>
        <ViewContent nodes={view.children} />
      </article>
    )
  }
}
