import { omit } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { CommentThreadController } from '@umstack/core'
import type { CommentThreadOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/comment-thread'

export type { CommentCounts, CommentItem, CommentReplyEvent, CommentResolveEvent, CommentThreadLabels, CommentThreadOptions } from '@umstack/core'

export interface CommentThreadProps extends CommentThreadOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof CommentThreadOptions | 'children' | 'ref'> {
  ref?: (element: HTMLElement) => void
}

export function CommentThread(props: CommentThreadProps) {
  const rest = omit(props, 'comments', 'label', 'resolved', 'defaultResolved', 'allowCommentResolve', 'allowNewComment', 'allowDelete',
    'collapseWhenResolved', 'readOnly', 'disabled', 'labels', 'onReply', 'onResolveChange', 'onDelete', 'i18n', 'class', 'ref')
  const view = useView(
    props,
    () => [props.comments, props.label, props.resolved, props.allowCommentResolve, props.allowNewComment, props.allowDelete, props.collapseWhenResolved, props.readOnly, props.disabled, props.labels],
    CommentThreadController,
  )

  return (
    <section aria-label={props.label} {...rest} {...view.attributes} ref={view.ref} class={['comment-thread', props.class]}>
      {view.children()}
    </section>
  )
}
