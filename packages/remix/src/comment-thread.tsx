import type { Handle, MixValue } from '@remix-run/component'
import { cls, CommentThreadController } from '@umstack/core'
import type { CommentThreadOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/comment-thread'

export type { CommentCounts, CommentItem, CommentReplyEvent, CommentResolveEvent, CommentThreadLabels, CommentThreadOptions } from '@umstack/core'

export interface CommentThreadProps extends CommentThreadOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

export function CommentThread(handle: Handle<CommentThreadProps>) {
  const render = useView(handle, CommentThreadController)

  return () => {
    const { id, label, class: className, mix } = handle.props
    const { attributes, content, bind } = render()
    return <section id={id} class={cls('comment-thread', className)} aria-label={label} {...attributes} mix={[bind, mix]}>{content}</section>
  }
}
