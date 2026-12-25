import type { UmChatMessage, UmChatMessageList } from '@umstack/web'
import { ChatExample, chatExampleInitials, chatExampleText, takeChatInput } from './chat-example'
import type { ChatExampleMessage, ChatExampleState } from './chat-example'
import { getContentLocale } from './i18n'
import { section, showcase } from './showcase'

const headings = {
  en: { conversation: 'Conversation with a streamed answer', statuses: 'Statuses and content', rtl: 'RTL', delivered: 'Delivered to the group', long: 'A plain message uses the full width.', unsafe: 'Unsafe addresses stay text' },
  uk: { conversation: 'Розмова з потоковою відповіддю', statuses: 'Стани та вміст', rtl: 'Справа наліво', delivered: 'Доставлено групі', long: 'Повідомлення без рамки займає всю ширину.', unsafe: 'Небезпечні адреси лишаються текстом' },
}

function setAttributes(element: HTMLElement, values: Record<string, string | boolean | undefined>) {
  for (const [name, value] of Object.entries(values)) {
    if (value === undefined || value === false) element.removeAttribute(name)
    else element.setAttribute(name, value === true ? '' : value)
  }
}

function button(label: string, press: () => void): HTMLButtonElement {
  const element = document.createElement('button')
  element.type = 'button'
  element.className = 'chat-example-button'
  element.textContent = label
  element.addEventListener('click', press)
  return element
}

function createMessage(message: ChatExampleMessage): UmChatMessage {
  const element = document.createElement('um-chat-message') as UmChatMessage
  const avatar = document.createElement('span')
  avatar.slot = 'avatar'
  avatar.className = 'chat-example-avatar'
  avatar.textContent = chatExampleInitials(message.author)
  element.append(avatar, document.createElement('p'))
  updateMessage(element, message)
  return element
}

function updateMessage(element: UmChatMessage, message: ChatExampleMessage) {
  // textContent keeps whatever the message contains as text.
  element.querySelector('p')!.textContent = message.text
  if (element.labels !== message.labels) element.labels = message.labels
  if (element.sources !== message.sources) element.sources = message.sources
  setAttributes(element, {
    author: message.author, time: message.time, side: message.side, variant: message.variant,
    'status-text': message.statusText, status: message.status, continued: message.continued,
  })
}

/** Mount one conversation built from the Web Components and return its cleanup. A page can hold several, so each needs its own name. */
function mountConversation(container: HTMLElement): () => void {
  const list = document.createElement('um-chat-message-list') as UmChatMessageList
  const form = document.createElement('form')
  const input = document.createElement('input')
  const shown = new Map<string, { element: UmChatMessage; message: ChatExampleMessage; action?: HTMLElement }>()
  const chat = new ChatExample(render)
  const { text } = chat
  const stop = button(text.stop, () => { chat.stop(); input.focus() })
  const send = button(text.send, () => {})

  list.setAttribute('label', container.dataset.chat ? `${text.conversation}: ${container.dataset.chat}` : text.conversation)
  list.toggleAttribute('follow-own', true)
  list.labels = text.list
  list.addEventListener('um-load-older', () => chat.loadOlder())
  input.name = 'message'
  input.required = true
  input.autocomplete = 'off'
  input.placeholder = text.placeholder
  input.setAttribute('aria-label', text.input)
  send.type = 'submit'
  form.className = 'chat-example-form'
  form.append(input, send, stop, button(text.receive, () => chat.receive()))
  form.addEventListener('submit', event => {
    if (chat.state.busy) event.preventDefault()
    else chat.send(takeChatInput(event))
  })
  container.classList.add('chat-example')
  container.append(list, form)

  function syncAction(entry: { element: UmChatMessage; message: ChatExampleMessage; action?: HTMLElement }) {
    const { id, status, variant } = entry.message
    const kind = status === 'failed' ? 'retry' : variant === 'plain' && status !== 'streaming' ? 'copy' : undefined
    if (entry.action?.dataset.kind === kind) return
    entry.action?.remove()
    entry.action = undefined
    if (!kind) return
    const action = kind === 'retry' ? button(text.retry, () => chat.retry(id)) : document.createElement('um-copy-button')
    if (kind === 'copy') {
      setAttributes(action, { text: entry.message.text, label: text.copy, 'copied-label': text.copied, size: 'sm', variant: 'light', 'icon-only': true })
    }
    action.dataset.kind = kind
    action.slot = 'actions'
    entry.element.append(action)
    entry.action = action
  }

  function render({ messages, hasOlder, loadingOlder, busy }: ChatExampleState) {
    const older: UmChatMessage[] = []
    const newer: UmChatMessage[] = []
    let known = shown.size === 0
    for (const message of messages) {
      let entry = shown.get(message.id)
      if (entry) {
        known = true
        if (entry.message !== message) updateMessage(entry.element, message)
        entry.message = message
      } else {
        entry = { element: createMessage(message), message }
        shown.set(message.id, entry)
        if (known) newer.push(entry.element)
        else older.push(entry.element)
      }
      syncAction(entry)
    }
    if (older.length) list.prependMessages(...older)
    list.append(...newer)
    setAttributes(list, { 'has-older': hasOlder, 'loading-older': loadingOlder })
    send.disabled = busy
    stop.hidden = !messages.some(message => message.status === 'streaming')
  }

  render(chat.state)
  return () => chat.dispose()
}

export function chatMessagePreview(c: HTMLElement) {
  const text = chatExampleText()
  const heading = headings[getContentLocale()]
  c.innerHTML = showcase(
    section(heading.conversation, '<div data-chat style="inline-size:100%"></div>'),
    section(heading.statuses, '<div data-chat-statuses class="chat-example"></div>'),
    section(heading.rtl, `<div dir="rtl" data-chat="${heading.rtl}" style="inline-size:100%"></div>`),
    section('Remix', '<div data-chat-remix style="inline-size:100%"></div>'),
  )

  const examples: ChatExampleMessage[] = [
    { id: 'sending', author: text.me, side: 'end', status: 'sending', text: text.question },
    { id: 'sent', author: text.me, side: 'end', status: 'sent', text: text.followUp, continued: true },
    { id: 'delivered', author: text.me, side: 'end', status: 'delivered', text: heading.delivered, continued: true },
    { id: 'read', author: text.me, side: 'end', status: 'read', text: text.question, time: '10:24' },
    { id: 'failed', author: text.me, side: 'end', status: 'failed', statusText: text.noConnection, text: text.followUp },
    { id: 'streaming', author: text.assistant, status: 'streaming', text: '' },
    { id: 'plain', author: text.assistant, variant: 'plain', text: heading.long, time: '10:30', sources: [...text.sources, { title: heading.unsafe, url: 'javascript:alert(1)' }] },
  ]
  c.querySelector('[data-chat-statuses]')!.append(...examples.map(message => createMessage({ ...message, labels: text.message })))

  const cleanups = [...c.querySelectorAll<HTMLElement>('[data-chat]')].map(mountConversation)
  let disposed = false
  void import('./remix-chat-message').then(({ mountRemixChatMessage }) => {
    if (!disposed) cleanups.push(mountRemixChatMessage(c.querySelector('[data-chat-remix]')!))
  })
  return () => {
    disposed = true
    cleanups.forEach(run => run())
  }
}
