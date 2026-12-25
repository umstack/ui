import { act, StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import { chatMessageContract } from '../../core/test-support/chat-message-contract.js'
import { ChatMessage, ChatMessageList } from '../src/chat-message.js'

const testGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
const runAct = async (fn: () => void | Promise<void>) => {
  testGlobal.IS_REACT_ACT_ENVIRONMENT = true
  try {
    await act(fn)
  } finally {
    delete testGlobal.IS_REACT_ACT_ENVIRONMENT
  }
}

chatMessageContract('React', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  let current = initial
  const draw = () => runAct(async () => {
    const { messages, ...props } = current
    root.render(
      <StrictMode>
        <ChatMessageList {...props}>
          {messages.map(({ id, text, avatar, action, ...message }) => (
            <ChatMessage key={id} {...message} avatar={avatar && <b>{avatar}</b>} actions={action && <button type="button">{action}</button>}><p>{text}</p></ChatMessage>
          ))}
        </ChatMessageList>
      </StrictMode>,
    )
  })
  await draw()
  return {
    container,
    flush: () => runAct(async () => { await Promise.resolve() }),
    update: async next => {
      current = { ...current, ...next }
      await draw()
    },
    destroy: () => runAct(async () => { root.unmount() }),
  }
})

afterEach(() => document.body.replaceChildren())

it('hydrates server markup and forwards refs and attributes', async () => {
  const listRef = vi.fn(), messageRef = vi.fn()
  const chat = (
    <ChatMessageList label="Chat" id="chat" ref={listRef}>
      <ChatMessage author="Olena" id="first" className="wide" ref={messageRef}>Hello</ChatMessage>
    </ChatMessageList>
  )
  const container = document.createElement('div')
  container.innerHTML = renderToString(chat)
  document.body.append(container)
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  let root!: ReturnType<typeof hydrateRoot>
  await runAct(async () => { root = hydrateRoot(container, chat) })
  expect(error).not.toHaveBeenCalled()
  error.mockRestore()
  expect(listRef).toHaveBeenCalledWith(container.querySelector('section#chat'))
  expect(messageRef).toHaveBeenCalledWith(container.querySelector('article#first.chat-message.wide'))
  await runAct(async () => { root.unmount() })
})
