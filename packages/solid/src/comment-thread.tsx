import { createEffect, merge, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { CommentThreadController } from '@umstack/core'
import type { CommentThreadOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/comment-thread'

export type { CommentCounts, CommentItem, CommentReplyEvent, CommentResolveEvent, CommentThreadLabels, CommentThreadOptions } from '@umstack/core'

export interface CommentThreadProps extends CommentThreadOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof CommentThreadOptions | 'children' | 'ref'> {
  ref?: (element: HTMLElement) => void
}

export function CommentThread(props: CommentThreadProps) {
  const contextI18n = useI18n()
  const options = merge(props, { get i18n() { return props.i18n ?? contextI18n() } })
  const rest = omit(props, 'comments', 'label', 'resolved', 'defaultResolved', 'allowCommentResolve', 'allowNewComment', 'allowDelete',
    'collapseWhenResolved', 'readOnly', 'disabled', 'labels', 'i18n', 'onReply', 'onResolveChange', 'onDelete', 'class', 'ref')
  let root!: HTMLElement
  let controller: CommentThreadController | undefined
  onSettled(() => {
    const current = controller = new CommentThreadController(root, () => options)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.comments, props.label, props.resolved, props.allowCommentResolve, props.allowNewComment, props.allowDelete, props.collapseWhenResolved, props.readOnly, props.disabled, props.labels, options.i18n],
    () => { untrack(() => controller?.sync()) },
  )
  return <section aria-label={props.label} {...rest} ref={node => { root = node; untrack(() => props.ref?.(node)) }} class={['comment-thread', props.class]} />
}
