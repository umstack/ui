import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, CommentThreadController } from '@umstack/core'
import type { CommentThreadOptions } from '@umstack/core'
import { serverViewProps } from './server-view.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/comment-thread'

export type { CommentCounts, CommentItem, CommentReplyEvent, CommentResolveEvent, CommentThreadLabels, CommentThreadOptions } from '@umstack/core'

export interface CommentThreadProps extends CommentThreadOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

export function CommentThread(handle: Handle<CommentThreadProps>) {
  const contextI18n = useI18n(handle)
  const options = () => ({ ...handle.props, i18n: handle.props.i18n ?? contextI18n() })
  let controller: CommentThreadController | undefined
  const server = serverViewProps(new CommentThreadController(null, options))
  const bind = ref((node: HTMLElement, signal: AbortSignal) => {
    const current = controller = new CommentThreadController(node, options)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })

  return () => {
    const { id, label, class: className, mix } = handle.props
    handle.queueTask(() => controller?.sync())
    return <section {...server} id={id} class={cls('comment-thread', className)} aria-label={label} mix={[bind, mix]} />
  }
}
