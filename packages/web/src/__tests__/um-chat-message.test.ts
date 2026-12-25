import '../register.js'
import { afterEach, describe, expect, it } from 'vitest'
import { chatMessageContract } from '../../../core/test-support/chat-message-contract.js'
import type { ChatTestMessage, ChatTestProps } from '../../../core/test-support/chat-message-contract.js'
import type { UmChatMessage, UmChatMessageList } from '../elements/um-chat-message.js'

function setAttributes(element: HTMLElement, values: Record<string, string | boolean | undefined>) {
  for (const [name, value] of Object.entries(values)) {
    if (value === undefined || value === false) element.removeAttribute(name)
    else element.setAttribute(name, value === true ? '' : value)
  }
}

function applyMessage(element: UmChatMessage, message: ChatTestMessage) {
  const { author, time, dateTime, side, variant, status, statusText, continued, sources, labels } = message
  element.querySelector('p')!.textContent = message.text
  setAttributes(element, { author, time, datetime: dateTime, side, variant, status, 'status-text': statusText, continued })
  if (element.sources !== sources) element.sources = sources
  if (element.labels !== labels) element.labels = labels
}

function createMessage(message: ChatTestMessage) {
  const element = document.createElement('um-chat-message') as UmChatMessage
  element.id = message.id
  element.innerHTML = `
    ${message.avatar ? `<b slot="avatar">${message.avatar}</b>` : ''}
    <p></p>
    ${message.action ? `<button slot="actions" type="button">${message.action}</button>` : ''}`
  applyMessage(element, message)
  return element
}

function applyList(element: UmChatMessageList, { label, hasOlder, loadingOlder, followOwn, disableAnimation, labels }: ChatTestProps) {
  setAttributes(element, { label, 'has-older': hasOlder, 'loading-older': loadingOlder, 'follow-own': followOwn, 'disable-animation': disableAnimation })
  if (element.labels !== labels) element.labels = labels
}

chatMessageContract('Web', async initial => {
  const container = document.createElement('div')
  const element = document.createElement('um-chat-message-list') as UmChatMessageList
  let current = initial
  element.addEventListener('um-load-older', () => current.onLoadOlder?.())
  applyList(element, initial)
  element.append(...initial.messages.map(createMessage))
  container.append(element)
  document.body.append(container)
  const flush = async () => { await Promise.resolve(); await Promise.resolve() }
  return {
    container,
    flush,
    destroy: () => container.remove(),
    async update(next) {
      current = { ...current, ...next }
      const existing = new Map([...element.querySelectorAll<UmChatMessage>('um-chat-message')].map(node => [node.id, node]))
      const known = current.messages.findIndex(message => existing.has(message.id))
      const older: UmChatMessage[] = []
      current.messages.forEach((message, index) => {
        const node = existing.get(message.id)
        existing.delete(message.id)
        if (node) applyMessage(node, message)
        else if (index < known) older.push(createMessage(message))
        else element.append(createMessage(message))
      })
      for (const node of existing.values()) node.remove()
      if (older.length) element.prependMessages(...older)
      applyList(element, current)
      await flush()
    },
  }
})

describe('um-chat-message elements', () => {
  afterEach(() => document.body.replaceChildren())

  it('sorts parsed children into the avatar, body, and actions, and takes later text', async () => {
    document.body.innerHTML = `<um-chat-message author="Olena" status="unknown">
      <img slot="avatar" alt=""> Hello <b>there</b> <button slot="actions">Copy</button>
    </um-chat-message>`
    const message = document.querySelector('um-chat-message')!
    message.append('!')
    await Promise.resolve()
    expect(message.querySelector('.chat-message-body')!.textContent!.replace(/\s+/g, ' ').trim()).toBe('Hello there!')
    expect(message.querySelector('.chat-message-avatar > img')).not.toBeNull()
    expect(message.querySelector('.chat-message-actions > button')).not.toBeNull()
    expect(message.querySelector<HTMLElement>('.chat-message-status')!.hidden).toBe(true)
  })
})
