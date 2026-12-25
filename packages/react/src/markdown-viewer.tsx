import type { HTMLAttributes, Ref } from 'react'
import { cls, MarkdownViewerController, markdownViewerView } from '@umstack/core'
import type { MarkdownViewerOptions } from '@umstack/core'
import { useView } from './use-view.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/markdown-viewer'

export type { MarkdownViewerLabels } from '@umstack/core'

export interface MarkdownViewerProps extends MarkdownViewerOptions, Omit<HTMLAttributes<HTMLElement>, keyof MarkdownViewerOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLElement>
}

export function MarkdownViewer(props: MarkdownViewerProps) {
  const {
    content, label, headingOffset, openLinksInNewTab, allowImages, allowMailto, allowTel, maxLength, labels, i18n,
    className, ref, ...rest
  } = props
  const contextI18n = useI18n()
  const options = { ...props, i18n: props.i18n ?? contextI18n }
  const view = useView(options, ref, markdownViewerView, MarkdownViewerController)

  return <article aria-label={label} {...rest} {...view} className={cls('markdown-viewer', className)} />
}
