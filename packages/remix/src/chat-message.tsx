import { ref } from '@remix-run/component'
import type { Handle, MixValue, RemixNode } from '@remix-run/component'
import { ChatMessageListController, chatLatestIcon, chatMessageListLabels, chatMessageView, cls } from '@umstack/core'
import type { ChatMessageListOptions, ChatMessageOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/chat-message'

export type { ChatMessageLabels, ChatMessageListLabels, ChatMessageSource, ChatMessageStatus } from '@umstack/core'

export interface ChatMessageProps extends ChatMessageOptions {
  /** Decorative, because the author is named in text. */
  avatar?: RemixNode
  actions?: RemixNode
  class?: string
  /** Ready content. Strings are shown as text; the component never parses HTML or Markdown. */
  children?: RemixNode
  mix?: MixValue<HTMLElement>
}

export function ChatMessage(handle: Handle<ChatMessageProps>) {
  const contextI18n = useI18n(handle)
  return () => {
    const props = handle.props
    const view = chatMessageView({ ...props, i18n: props.i18n ?? contextI18n() })
    return (
      <article
        class={cls('chat-message', props.class)}
        aria-label={view.name}
        data-side={view.side}
        data-variant={view.variant}
        data-status={props.status}
        data-continued={props.continued ? '' : undefined}
        mix={props.mix}
      >
        {props.avatar != null && <div class="chat-message-avatar" aria-hidden="true">{props.avatar}</div>}
        <div class="chat-message-main">
          <div class="chat-message-header">
            <span class="chat-message-author" dir="auto">{props.author}</span>
            {props.time && <time class="chat-message-time" dateTime={props.dateTime}>{props.time}</time>}
          </div>
          <div class="chat-message-body" dir="auto">{props.children}</div>
          {view.sources.length > 0 && (
            <div class="chat-message-sources">
              <span class="chat-message-sources-label" aria-hidden="true">{view.labels.sources}</span>
              <ol role="list" aria-label={view.labels.sources}>
                {view.sources.map(({ title, href, external }, index) => (
                  <li key={index}>
                    {href ? (
                      <a class="chat-message-source" href={href} target={external ? '_blank' : undefined} rel={external ? 'noopener noreferrer' : undefined}>
                        <span class="chat-message-source-number" aria-hidden="true">{index + 1}</span>
                        {title}
                        {external && <span class="chat-message-source-note"> ({view.labels.newTab})</span>}
                      </a>
                    ) : (
                      <span class="chat-message-source">
                        <span class="chat-message-source-number" aria-hidden="true">{index + 1}</span>
                        {title}
                      </span>
                    )}
                  </li>
                ))}
              </ol>
            </div>
          )}
          <div class="chat-message-footer">
            {props.status && (
              <span class="chat-message-status">
                {view.statusIcon
                  ? <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d={view.statusIcon} /></svg>
                  : <span class="chat-message-dots" aria-hidden="true"><span /><span /><span /></span>}
                {view.statusText}
              </span>
            )}
            {props.actions != null && <div class="chat-message-actions" role="group" aria-label={view.labels.actions}>{props.actions}</div>}
          </div>
        </div>
      </article>
    )
  }
}

export interface ChatMessageListProps extends ChatMessageListOptions {
  class?: string
  /** ChatMessage elements with stable keys, oldest first. */
  children?: RemixNode
  mix?: MixValue<HTMLElement>
}

export function ChatMessageList(handle: Handle<ChatMessageListProps>) {
  const contextI18n = useI18n(handle)
  let controller: ChatMessageListController | undefined
  const bind = ref((node: HTMLElement, signal: AbortSignal) => {
    const current = controller = new ChatMessageListController(node, () => ({ ...handle.props, i18n: handle.props.i18n ?? contextI18n() }))
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })

  return () => {
    const props = handle.props
    const names = chatMessageListLabels(props.labels, props.i18n ?? contextI18n())
    handle.queueTask(() => controller?.sync())
    return (
      <section class={cls('chat-message-list', props.class)} aria-label={props.label} mix={[bind, props.mix]}>
        <div class="chat-message-list-viewport" role="group" aria-label={names.messages} tabIndex={0}>
          <button type="button" class="chat-message-list-older" hidden={!props.hasOlder} aria-disabled={props.loadingOlder ? 'true' : undefined}>
            {props.loadingOlder ? names.loadingOlder : names.loadOlder}
          </button>
          <div class="chat-message-list-items">{props.children}</div>
        </div>
        <button type="button" class="chat-message-list-latest" hidden>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d={chatLatestIcon} /></svg>
          <span />
        </button>
        <div class="chat-message-list-status" aria-live="polite" />
      </section>
    )
  }
}
