import type { ChatMessageLabels, ChatMessageListLabels } from '@umstack/core'
import { focusAfterUpdate, nextLevel, type ScreenProps } from '../screen'
import { button, heading, mountScreenFrame, node, onDetail, setAttributes, setFieldValue } from '../web-screen'
import { chatLabels, chatTexts, createChat, formatTime, loadChat, type ChatControls, type ChatData, type ChatEntry, type ChatSource, type ChatState } from './chat'

type Message = HTMLElement & { sources?: ChatSource[]; labels?: Partial<ChatMessageLabels> }

/** Draws the screen into `host`. Returns a function that cancels an open question and removes it. */
export function mountChatScreen(host: HTMLElement, { locale = 'en', headingLevel = 1, load = loadChat }: ScreenProps<ChatData> = {}): () => void {
  const texts = chatTexts[locale]
  const labels = chatLabels[locale]
  let chat: ChatControls | undefined
  const frame = mountScreenFrame(host, {
    ...texts,
    locale,
    headingLevel,
    load,
    content: data => {
      const messages = node<HTMLElement & { labels?: Partial<ChatMessageListLabels> }>('um-chat-message-list', { label: texts.messages })
      messages.labels = labels.list
      const prompts = node('div', { class: 'screen-row' })
      const field = node('um-input', { label: texts.question, autocomplete: 'off', clearable: 'false' })
      const shown = new Map<number, { message: Message; text: Text; retry?: HTMLElement; entry?: ChatEntry }>()
      const focusQuestion = () => focusAfterUpdate(() => field, 'input')

      const showEntry = (entry: ChatEntry) => {
        let item = shown.get(entry.id)
        if (item?.entry === entry) return
        if (!item) {
          const text = document.createTextNode('')
          const message = node<Message>('um-chat-message', {
            author: entry.from === 'user' ? texts.you : texts.assistant,
            side: entry.from === 'user' ? 'end' : 'start',
          }, node('span', {}, text))
          message.labels = labels.message
          item = { message, text }
          shown.set(entry.id, item)
        }
        item.entry = entry
        item.text.data = entry.text
        item.message.sources = entry.sources
        item.retry?.remove()
        item.retry = undefined
        if (entry.status === 'failed') {
          item.retry = button(texts.retry, { slot: 'actions', size: 'sm', variant: 'light' }, () => {
            chat?.retry(entry.id)
            focusQuestion()
          })
          item.message.append(item.retry)
        }
        // The list reads the message aloud when the status changes, so the status comes last.
        setAttributes(item.message, {
          time: formatTime(locale, entry.date),
          datetime: entry.date,
          status: entry.from === 'user' || entry.status !== 'sent' ? entry.status : undefined,
        })
        if (!item.message.isConnected) messages.append(item.message)
      }
      const show = (state: ChatState) => {
        for (const [id, { message }] of shown) {
          if (state.entries.some(entry => entry.id === id)) continue
          message.remove()
          shown.delete(id)
        }
        state.entries.forEach(showEntry)
        setAttributes(field, { 'error-message': state.error })
        setFieldValue(field, state.draft)
      }

      const form = node('form', { class: 'screen-row screen-row-end', novalidate: true },
        node('div', { class: 'screen-grow' }, field),
        button(texts.send, { type: 'submit', color: 'primary' }),
        button(texts.newChat, { variant: 'light' }, () => {
          chat?.reset()
          focusQuestion()
        }))
      form.addEventListener('submit', event => {
        event.preventDefault()
        chat?.send()
        focusQuestion()
      })
      onDetail<{ value: string }>(field, 'um-value-change', ({ value }) => chat?.write(value))

      prompts.append(...data.prompts.map(prompt => button(prompt, { size: 'sm', variant: 'flat' }, () => { chat?.send(prompt) })))
      chat?.stop()
      chat = createChat(locale, show)
      chat.open(data)
      return [node('div', { class: 'screen-stack' }, messages, heading(nextLevel(headingLevel), texts.prompts), prompts, form)]
    },
  })
  return () => {
    chat?.stop()
    frame.remove()
  }
}
