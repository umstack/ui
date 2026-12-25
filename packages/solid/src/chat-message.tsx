import { children, createEffect, createMemo, For, omit, onSettled, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { ChatMessageListController, chatLatestIcon, chatMessageListLabels, chatMessageView } from '@umstack/core'
import type { ChatMessageListOptions, ChatMessageOptions, ChatMessageSourceView } from '@umstack/core'
import '@umstack/core/css/chat-message'

export type { ChatMessageLabels, ChatMessageListLabels, ChatMessageSource, ChatMessageStatus } from '@umstack/core'

function hasContent(value: unknown): boolean {
  if (value == null || value === false || value === '') return false
  return !Array.isArray(value) || value.length > 0
}

export interface ChatMessageProps extends ChatMessageOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof ChatMessageOptions | 'children'> {
  /** Decorative, because the author is named in text. */
  avatar?: JSX.Element
  actions?: JSX.Element
  /** Ready content. Strings are shown as text; the component never parses HTML or Markdown. */
  children?: JSX.Element
}

export function ChatMessage(props: ChatMessageProps) {
  const rest = omit(props, 'author', 'time', 'dateTime', 'side', 'variant', 'status', 'statusText', 'continued', 'sources', 'labels',
    'avatar', 'actions', 'class', 'children')
  const view = createMemo(() => chatMessageView(props))
  const avatar = children(() => props.avatar)
  const actions = children(() => props.actions)
  const source = (item: ChatMessageSourceView, index: () => number) => {
    const content = () => <><span class="chat-message-source-number" aria-hidden="true">{index() + 1}</span>{item.title}</>
    return (
      <li>
        <Show when={item.href} fallback={<span class="chat-message-source">{content()}</span>}>
          <a class="chat-message-source" href={item.href} target={item.external ? '_blank' : undefined} rel={item.external ? 'noopener noreferrer' : undefined}>
            {content()}
            <Show when={item.external}><span class="chat-message-source-note"> ({view().labels.newTab})</span></Show>
          </a>
        </Show>
      </li>
    )
  }

  return (
    <article
      {...rest}
      class={['chat-message', props.class]}
      aria-label={view().name}
      data-side={view().side}
      data-variant={view().variant}
      data-status={props.status}
      data-continued={props.continued ? '' : undefined}
    >
      <Show when={hasContent(avatar())}><div class="chat-message-avatar" aria-hidden="true">{avatar()}</div></Show>
      <div class="chat-message-main">
        <div class="chat-message-header">
          <span class="chat-message-author" dir="auto">{props.author}</span>
          <Show when={props.time}><time class="chat-message-time" datetime={props.dateTime}>{props.time}</time></Show>
        </div>
        <div class="chat-message-body" dir="auto">{props.children}</div>
        <Show when={view().sources.length > 0}>
          <div class="chat-message-sources">
            <span class="chat-message-sources-label" aria-hidden="true">{view().labels.sources}</span>
            <ol role="list" aria-label={view().labels.sources}><For each={view().sources}>{source}</For></ol>
          </div>
        </Show>
        <div class="chat-message-footer">
          <Show when={props.status}>
            <span class="chat-message-status">
              <Show
                when={view().statusIcon}
                fallback={<span class="chat-message-dots" aria-hidden="true"><span /><span /><span /></span>}
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d={view().statusIcon} /></svg>
              </Show>
              {view().statusText}
            </span>
          </Show>
          <Show when={hasContent(actions())}>
            <div class="chat-message-actions" role="group" aria-label={view().labels.actions}>{actions()}</div>
          </Show>
        </div>
      </div>
    </article>
  )
}

export interface ChatMessageListProps extends ChatMessageListOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof ChatMessageListOptions | 'children' | 'ref'> {
  ref?: (element: HTMLElement) => void
  /** ChatMessage elements, oldest first. */
  children?: JSX.Element
}

export function ChatMessageList(props: ChatMessageListProps) {
  const rest = omit(props, 'label', 'hasOlder', 'loadingOlder', 'onLoadOlder', 'followOwn', 'disableAnimation', 'labels', 'class', 'ref', 'children')
  let root!: HTMLElement
  let controller: ChatMessageListController | undefined
  const names = createMemo(() => chatMessageListLabels(props.labels))
  onSettled(() => {
    const current = controller = new ChatMessageListController(root, () => props)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.hasOlder, props.loadingOlder, props.labels],
    () => { untrack(() => controller?.sync()) },
  )

  return (
    <section
      {...rest}
      ref={node => { root = node; untrack(() => props.ref?.(node)) }}
      class={['chat-message-list', props.class]}
      aria-label={props.label}
    >
      <div class="chat-message-list-viewport" role="group" aria-label={names().messages} tabindex={0}>
        <button type="button" class="chat-message-list-older" hidden={!props.hasOlder} aria-disabled={props.loadingOlder ? 'true' : undefined}>
          {props.loadingOlder ? names().loadingOlder : names().loadOlder}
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
