import { createSignal, flush as flushSolid, For, Show } from 'solid-js'
import { render } from '@solidjs/web'
import { chatMessageContract } from '../../core/test-support/chat-message-contract.js'
import { ChatMessage, ChatMessageList } from '../src/chat-message.js'

chatMessageContract('Solid', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const { messages: initialMessages, ...initialProps } = initial
  const [props, setProps] = createSignal(initialProps)
  const [messages, setMessages] = createSignal(initialMessages)
  const destroy = render(() => (
    <ChatMessageList {...props()}>
      <For each={messages()} keyed={message => message.id}>
        {message => (
          <ChatMessage
            author={message().author}
            time={message().time}
            dateTime={message().dateTime}
            side={message().side}
            variant={message().variant}
            status={message().status}
            statusText={message().statusText}
            continued={message().continued}
            sources={message().sources}
            labels={message().labels}
            avatar={<Show when={message().avatar}><b>{message().avatar}</b></Show>}
            actions={<Show when={message().action}><button type="button">{message().action}</button></Show>}
          >
            <p>{message().text}</p>
          </ChatMessage>
        )}
      </For>
    </ChatMessageList>
  ), container)
  const flush = async () => { flushSolid(); await Promise.resolve(); await Promise.resolve() }
  await flush()
  return {
    container,
    flush,
    destroy,
    async update({ messages: nextMessages, ...next }) {
      if (nextMessages) setMessages(nextMessages)
      setProps(previous => ({ ...previous, ...next }))
      await flush()
    },
  }
})
