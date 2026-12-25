import type { Handle, MixValue } from '@remix-run/component'
import { cls, MarkdownViewerController } from '@umstack/core'
import type { MarkdownViewerOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/markdown-viewer'

export type { MarkdownViewerLabels } from '@umstack/core'

export interface MarkdownViewerProps extends MarkdownViewerOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

export function MarkdownViewer(handle: Handle<MarkdownViewerProps>) {
  const render = useView(handle, MarkdownViewerController)

  return () => {
    const { id, label, class: className, mix } = handle.props
    const { attributes, content, bind } = render()
    return <article id={id} class={cls('markdown-viewer', className)} aria-label={label} {...attributes} mix={[bind, mix]}>{content}</article>
  }
}
