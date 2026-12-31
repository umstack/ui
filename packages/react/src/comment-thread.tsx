import type { HTMLAttributes, Ref } from 'react'
import { cls, CommentThreadController } from '@umstack/core'
import type { CommentThreadOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/comment-thread'

export type { CommentCounts, CommentItem, CommentReplyEvent, CommentResolveEvent, CommentThreadLabels, CommentThreadOptions } from '@umstack/core'

export interface CommentThreadProps extends CommentThreadOptions, Omit<HTMLAttributes<HTMLElement>, keyof CommentThreadOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLElement>
}

export function CommentThread(props: CommentThreadProps) {
  const {
    comments, label, resolved, defaultResolved, allowCommentResolve, allowNewComment, allowDelete,
    collapseWhenResolved, readOnly, disabled, labels, i18n, onReply, onResolveChange, onDelete,
    className, ref, ...rest
  } = props
  const view = useView(props, ref, CommentThreadController)

  return <section aria-label={label} {...rest} {...view} className={cls('comment-thread', className)} />
}
