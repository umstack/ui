import { createEffect, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { MarkdownViewerController, markdownViewerView } from '@umstack/core'
import type { MarkdownViewerOptions } from '@umstack/core'
import { firstContent } from './view-content.js'
import '@umstack/core/css/markdown-viewer'

export type { MarkdownViewerLabels } from '@umstack/core'

export interface MarkdownViewerProps extends MarkdownViewerOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof MarkdownViewerOptions | 'children' | 'ref'> {
  ref?: (element: HTMLElement) => void
}

export function MarkdownViewer(props: MarkdownViewerProps) {
  const rest = omit(props, 'content', 'label', 'headingOffset', 'openLinksInNewTab', 'allowImages',
    'allowMailto', 'allowTel', 'maxLength', 'labels', 'class', 'ref')
  let root!: HTMLElement
  let controller: MarkdownViewerController | undefined
  const first = untrack(() => firstContent(() => markdownViewerView(props)))
  onSettled(() => {
    const current = controller = new MarkdownViewerController(root, () => props)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.content, props.label, props.headingOffset, props.openLinksInNewTab, props.allowImages, props.allowMailto, props.allowTel, props.maxLength, props.labels],
    () => { untrack(() => controller?.sync()) },
  )

  return (
    <article
      aria-label={props.label}
      {...rest}
      {...first.attributes}
      ref={node => { root = node; untrack(() => props.ref?.(node)) }}
      class={['markdown-viewer', props.class]}
    >
      {first.children()}
    </article>
  )
}
