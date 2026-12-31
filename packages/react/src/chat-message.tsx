import { useLayoutEffect, useRef, type HTMLAttributes, type ReactNode, type Ref } from 'react'
import { ChatMessageListController, chatLatestIcon, chatMessageListLabels, chatMessageView, cls } from '@umstack/core'
import type { ChatMessageListOptions, ChatMessageOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/chat-message'

export type { ChatMessageLabels, ChatMessageListLabels, ChatMessageSource, ChatMessageStatus } from '@umstack/core'

export interface ChatMessageProps extends ChatMessageOptions, Omit<HTMLAttributes<HTMLElement>, keyof ChatMessageOptions> {
  /** Decorative, because the author is named in text. */
  avatar?: ReactNode
  actions?: ReactNode
  /** Ready content. Strings are shown as text; the component never parses HTML or Markdown. */
  children?: ReactNode
  ref?: Ref<HTMLElement>
}

export function ChatMessage({
  author,
  time,
  dateTime,
  side,
  variant,
  status,
  statusText,
  continued,
  sources,
  labels,
  i18n: propsI18n,
  avatar,
  actions,
  className,
  children,
  ...rest
}: ChatMessageProps) {
  const contextI18n = useI18n()
  const view = chatMessageView({ author, time, side, variant, status, statusText, sources, labels, i18n: propsI18n ?? contextI18n })
  return (
    <article
      {...rest}
      className={cls('chat-message', className)}
      aria-label={view.name}
      data-side={view.side}
      data-variant={view.variant}
      data-status={status}
      data-continued={continued ? '' : undefined}
    >
      {avatar != null && <div className="chat-message-avatar" aria-hidden="true">{avatar}</div>}
      <div className="chat-message-main">
        <div className="chat-message-header">
          <span className="chat-message-author" dir="auto">{author}</span>
          {time && <time className="chat-message-time" dateTime={dateTime}>{time}</time>}
        </div>
        <div className="chat-message-body" dir="auto">{children}</div>
        {view.sources.length > 0 && (
          <div className="chat-message-sources">
            <span className="chat-message-sources-label" aria-hidden="true">{view.labels.sources}</span>
            <ol role="list" aria-label={view.labels.sources}>
              {view.sources.map(({ title, href, external }, index) => {
                const content = <><span className="chat-message-source-number" aria-hidden="true">{index + 1}</span>{title}</>
                return (
                  <li key={index}>
                    {href ? (
                      <a className="chat-message-source" href={href} target={external ? '_blank' : undefined} rel={external ? 'noopener noreferrer' : undefined}>
                        {content}
                        {external && <span className="chat-message-source-note"> ({view.labels.newTab})</span>}
                      </a>
                    ) : <span className="chat-message-source">{content}</span>}
                  </li>
                )
              })}
            </ol>
          </div>
        )}
        <div className="chat-message-footer">
          {status && (
            <span className="chat-message-status">
              {view.statusIcon
                ? <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={view.statusIcon} /></svg>
                : <span className="chat-message-dots" aria-hidden="true"><span /><span /><span /></span>}
              {view.statusText}
            </span>
          )}
          {actions != null && <div className="chat-message-actions" role="group" aria-label={view.labels.actions}>{actions}</div>}
        </div>
      </div>
    </article>
  )
}

export interface ChatMessageListProps extends ChatMessageListOptions, Omit<HTMLAttributes<HTMLElement>, keyof ChatMessageListOptions> {
  /** ChatMessage elements with stable keys, oldest first. */
  children?: ReactNode
  ref?: Ref<HTMLElement>
}

export function ChatMessageList(props: ChatMessageListProps) {
  const { label, hasOlder, loadingOlder, onLoadOlder, followOwn, disableAnimation, labels, i18n: propsI18n, className, children, ref, ...rest } = props
  const contextI18n = useI18n()
  const resolvedI18n = propsI18n ?? contextI18n
  const root = useRef<HTMLElement>(null)
  const latest = useRef<ChatMessageListOptions>({ ...props, i18n: resolvedI18n })
  const controller = useRef<ChatMessageListController>(undefined)
  const mergedRef = useMergedRef(root, ref)
  const names = chatMessageListLabels(labels, resolvedI18n)

  // Declared before the connection so that the first sync reads committed props.
  useLayoutEffect(() => {
    latest.current = { ...props, i18n: resolvedI18n }
    controller.current?.sync()
  })
  useLayoutEffect(() => {
    const current = controller.current ??= new ChatMessageListController(root.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [])

  return (
    <section {...rest} ref={mergedRef} className={cls('chat-message-list', className)} aria-label={label}>
      <div className="chat-message-list-viewport" role="group" aria-label={names.messages} tabIndex={0}>
        <button type="button" className="chat-message-list-older" hidden={!hasOlder} aria-disabled={loadingOlder ? 'true' : undefined}>
          {loadingOlder ? names.loadingOlder : names.loadOlder}
        </button>
        <div className="chat-message-list-items">{children}</div>
      </div>
      <button type="button" className="chat-message-list-latest" hidden>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={chatLatestIcon} /></svg>
        <span />
      </button>
      <div className="chat-message-list-status" aria-live="polite" />
    </section>
  )
}
