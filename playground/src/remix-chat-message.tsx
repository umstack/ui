import { on } from '@remix-run/component'
import type { Handle } from '@remix-run/component'
import { ChatMessage, ChatMessageList } from '@umstack/remix/chat-message'
import { CopyButton } from '@umstack/remix/copy-button'
import { ChatExample, chatExampleInitials, takeChatInput } from './chat-example'
import { mountRemixWithI18n } from './remix-i18n'

function ChatMessageExample(handle: Handle) {
  const chat = new ChatExample(() => { void handle.update() })
  handle.signal.addEventListener('abort', () => chat.dispose(), { once: true })
  const { text } = chat
  return () => {
    const { messages, hasOlder, loadingOlder, busy } = chat.state
    return (
      <div class="chat-example">
        <ChatMessageList label={`Remix: ${text.conversation}`} labels={text.list} hasOlder={hasOlder} loadingOlder={loadingOlder} followOwn onLoadOlder={() => chat.loadOlder()}>
          {messages.map(({ id, text: content, ...message }) => (
            <ChatMessage
              key={id}
              {...message}
              avatar={<span class="chat-example-avatar">{chatExampleInitials(message.author)}</span>}
              actions={message.status === 'failed'
                ? <button type="button" class="chat-example-button" mix={on('click', () => chat.retry(id))}>{text.retry}</button>
                : message.variant === 'plain' && !message.status ? <CopyButton text={content} label={text.copy} copiedLabel={text.copied} setup={{ size: 'sm', variant: 'light', iconOnly: true }} /> : undefined}
            >
              <p>{content}</p>
            </ChatMessage>
          ))}
        </ChatMessageList>
        <form class="chat-example-form" mix={on('submit', event => { if (busy) event.preventDefault(); else chat.send(takeChatInput(event)) })}>
          <input name="message" required autoComplete="off" aria-label={text.input} placeholder={text.placeholder} />
          <button type="submit" class="chat-example-button" disabled={busy}>{text.send}</button>
          <button type="button" class="chat-example-button" mix={on('click', () => chat.receive())}>{text.receive}</button>
        </form>
      </div>
    )
  }
}

export function mountRemixChatMessage(container: HTMLElement) {
  return mountRemixWithI18n(container, () => <ChatMessageExample />)
}
