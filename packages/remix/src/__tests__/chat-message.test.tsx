import { createRoot } from '@remix-run/component'
import { chatMessageContract } from '../../../core/test-support/chat-message-contract.js'
import { ChatMessage, ChatMessageList } from '../chat-message.js'

chatMessageContract('Remix', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  let current = initial
  const draw = () => {
    const { messages, ...props } = current
    root.render(
      <ChatMessageList {...props}>
        {messages.map(({ id, text, avatar, action, ...message }) => (
          <ChatMessage key={id} {...message} avatar={avatar && <b>{avatar}</b>} actions={action && <button type="button">{action}</button>}><p>{text}</p></ChatMessage>
        ))}
      </ChatMessageList>,
    )
    root.flush()
  }
  const flush = async () => { await Promise.resolve(); root.flush(); await Promise.resolve() }
  draw()
  return {
    container,
    flush,
    destroy: () => root.dispose(),
    async update(next) {
      current = { ...current, ...next }
      draw()
      await flush()
    },
  }
})
