import { useEffect, useLayoutEffect, useRef, type HTMLAttributes, type Ref } from 'react'
import { cls, CommentThreadController } from '@umstack/core'
import type { CommentThreadOptions } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'
import { useServerView } from './server-view.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/comment-thread'

export type { CommentCounts, CommentItem, CommentReplyEvent, CommentResolveEvent, CommentThreadLabels, CommentThreadOptions } from '@umstack/core'

export interface CommentThreadProps extends CommentThreadOptions, Omit<HTMLAttributes<HTMLElement>, keyof CommentThreadOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLElement>
}

const useIsomorphicLayoutEffect = typeof document !== 'undefined' ? useLayoutEffect : useEffect

export function CommentThread(props: CommentThreadProps) {
  const {
    comments, label, resolved, defaultResolved, allowCommentResolve, allowNewComment, allowDelete,
    collapseWhenResolved, readOnly, disabled, labels, i18n, onReply, onResolveChange, onDelete,
    className, ref, ...rest
  } = props
  const contextI18n = useI18n()
  const options = { ...props, i18n: props.i18n ?? contextI18n }
  const root = useRef<HTMLElement>(null)
  const latest = useRef(options)
  const controller = useRef<CommentThreadController>(undefined)
  const mergedRef = useMergedRef(root, ref)

  useIsomorphicLayoutEffect(() => {
    latest.current = options
    controller.current?.sync()
  })
  useIsomorphicLayoutEffect(() => {
    const current = controller.current ??= new CommentThreadController(root.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [])

  const server = useServerView(() => new CommentThreadController(null, () => options))
  return <section {...server} aria-label={label} {...rest} ref={mergedRef} className={cls('comment-thread', className)} />
}
