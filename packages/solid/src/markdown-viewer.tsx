import { omit } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { MarkdownViewerController } from '@umstack/core'
import type { MarkdownViewerOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/markdown-viewer'

export type { MarkdownViewerLabels } from '@umstack/core'

export interface MarkdownViewerProps extends MarkdownViewerOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof MarkdownViewerOptions | 'children' | 'ref'> {
  ref?: (element: HTMLElement) => void
}

export function MarkdownViewer(props: MarkdownViewerProps) {
  const rest = omit(props, 'content', 'label', 'headingOffset', 'openLinksInNewTab', 'allowImages',
    'allowMailto', 'allowTel', 'maxLength', 'labels', 'i18n', 'class', 'ref')
  const view = useView(
    props,
    () => [props.content, props.label, props.headingOffset, props.openLinksInNewTab, props.allowImages, props.allowMailto, props.allowTel, props.maxLength, props.labels],
    MarkdownViewerController,
  )

  return (
    <article
      aria-label={props.label}
      {...rest}
      {...view.attributes}
      ref={view.ref}
      class={['markdown-viewer', props.class]}
    >
      {view.children()}
    </article>
  )
}
