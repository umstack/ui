import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ChatMessageListOptions, ChatMessageOptions } from '../src/chat-message.js'
import { stubChatLayout } from '../src/__tests__/chat-message-layout.js'
import type { ChatLayout } from '../src/__tests__/chat-message-layout.js'

export interface ChatTestMessage extends ChatMessageOptions {
  id: string
  text: string
  /** Text of an image inside the avatar. */
  avatar?: string
  /** Name of one action button. */
  action?: string
}
export interface ChatTestProps extends ChatMessageListOptions {
  messages: ChatTestMessage[]
}
export interface ChatTestView {
  container: HTMLElement
  update: (props: Partial<ChatTestProps>) => Promise<void>
  flush: () => Promise<void>
  destroy: () => void | Promise<void>
}

const message = (id: string, text = `Text ${id}`, rest: Partial<ChatTestMessage> = {}): ChatTestMessage => ({ id, text, author: 'Olena', ...rest })
const many = (...ids: string[]) => ids.map(id => message(id))

/**
 * Run the same user-visible contract against each adapter's actual renderer. Render one ChatMessageList
 * with one keyed ChatMessage per entry: `<p>{text}</p>` as content, `<b>{avatar}</b>` as avatar,
 * and `<button type="button">{action}</button>` as action, each only when set.
 */
export function chatMessageContract(adapter: string, mount: (props: ChatTestProps) => Promise<ChatTestView>) {
  describe(`${adapter} ChatMessageList runtime`, () => {
    let view: ChatTestView
    let layout: ChatLayout
    let props: ChatTestProps
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      layout = stubChatLayout()
    })
    afterEach(async () => {
      await view?.destroy()
      document.body.replaceChildren()
      layout.restore()
      vi.useRealTimers()
    })
    const setup = async (initial: Partial<ChatTestProps> = {}) => {
      props = { label: 'Course chat', messages: many('a', 'b', 'c', 'd', 'e'), ...initial }
      view = await mount(props)
      await view.flush()
    }
    const update = async (next: Partial<ChatTestProps>) => {
      props = { ...props, ...next }
      await view.update(next)
      await view.flush()
      layout.resize()
    }
    const add = (...added: ChatTestMessage[]) => update({ messages: [...props.messages, ...added] })
    const replace = (id: string, next: Partial<ChatTestMessage>) =>
      update({ messages: props.messages.map(entry => entry.id === id ? { ...entry, ...next } : entry) })
    const get = (name: string) => view.container.querySelector<HTMLElement>(`.chat-message-list-${name}`)!
    const articles = () => [...view.container.querySelectorAll<HTMLElement>('.chat-message')]
    const text = (node: Element | null) => node?.textContent?.replace(/\s+/g, ' ').trim()
    const announced = () => [...get('status').children].map(text)
    const atEnd = () => get('viewport').scrollTop === get('viewport').scrollHeight - get('viewport').clientHeight
    const top = (index: number) => articles()[index]!.getBoundingClientRect().top
    const scroll = (offset: number) => {
      get('viewport').scrollTop = offset
      get('viewport').dispatchEvent(new Event('scroll'))
    }

    it('renders named messages with their author, time, status, actions, and decorative avatar', async () => {
      await setup({
        messages: [
          message('a', 'Is the exam on Monday?', { time: '10:24', dateTime: '2026-12-25T10:24', avatar: 'OK' }),
          message('b', 'Yes, at nine.', { author: 'Dean', side: 'end', variant: 'plain', status: 'read', action: 'Copy', continued: true }),
        ],
      })
      expect(view.container.querySelector('section')!.getAttribute('aria-label')).toBe('Course chat')
      expect([get('viewport').getAttribute('role'), get('viewport').getAttribute('aria-label'), get('viewport').tabIndex]).toEqual(['group', 'Messages', 0])
      const [first, second] = articles() as [HTMLElement, HTMLElement]
      expect(first.matches('article, [role="article"]')).toBe(true)
      expect([first, second].map(node => node.getAttribute('aria-label'))).toEqual(['Olena, 10:24', 'Dean'])
      expect([first.dataset.side, first.dataset.variant, first.dataset.status]).toEqual(['start', 'bubble', undefined])
      expect([second.dataset.side, second.dataset.variant, second.dataset.status]).toEqual(['end', 'plain', 'read'])
      expect([first, second].map(node => node.hasAttribute('data-continued'))).toEqual([false, true])
      expect(first.querySelector('time')!.getAttribute('datetime')).toBe('2026-12-25T10:24')
      expect(text(first.querySelector('.chat-message-body'))).toBe('Is the exam on Monday?')
      expect(text(first.querySelector('.chat-message-avatar[aria-hidden="true"]'))).toBe('OK')
      expect(text(second.querySelector('.chat-message-status'))).toBe('Read')
      const actions = second.querySelector('.chat-message-actions')!
      expect([actions.getAttribute('role'), actions.getAttribute('aria-label'), text(actions)]).toEqual(['group', 'Message actions', 'Copy'])
      expect(first.querySelector('.chat-message-actions button')).toBeNull()
      expect(get('status').getAttribute('aria-live')).toBe('polite')
      expect(announced()).toEqual([])
    })

    it('shows content as text and links only safe sources', async () => {
      await setup({
        messages: [message('a', '<img src=x onerror=alert(1)>', {
          sources: [
            { title: 'Study rules', url: 'https://example.edu/rules' },
            { title: 'Timetable', url: '/timetable' },
            { title: 'Bad', url: ' java\nscript:alert(1)' },
            { title: 'Book' },
          ],
        })],
      })
      expect(articles()[0]!.querySelector('img')).toBeNull()
      const items = [...articles()[0]!.querySelectorAll('ol[aria-label="Sources"] > li')]
      expect(items.map(text)).toEqual(['1Study rules (opens in a new tab)', '2Timetable', '3Bad', '4Book'])
      expect(items.map(item => item.querySelector('a')?.getAttribute('href'))).toEqual(['https://example.edu/rules', '/timetable', undefined, undefined])
      expect(items.map(item => item.querySelector('a')?.getAttribute('rel') ?? null)).toEqual(['noopener noreferrer', null, null, null])
    })

    it('opens at the newest message and follows new messages and growing text', async () => {
      await setup()
      expect(atEnd()).toBe(true)
      expect(get('latest').hidden).toBe(true)
      expect(get('older').hidden).toBe(true)
      await add(message('f', 'New'))
      expect(atEnd()).toBe(true)
      await replace('f', { text: 'New and much longer than before' })
      expect(atEnd()).toBe(true)
      expect(get('latest').hidden).toBe(true)
    })

    it('leaves a reader who scrolled up in place, counts new messages, and returns on request', async () => {
      await setup()
      scroll(120)
      expect(get('latest').hidden).toBe(false)
      expect(text(get('latest'))).toBe('Jump to latest')
      await add(message('f'), message('g'), message('h', 'Mine', { side: 'end' }))
      await replace('g', { text: 'Edited to be longer' })
      expect(get('viewport').scrollTop).toBe(120)
      expect(text(get('latest'))).toBe('2 new messages')
      get('latest').focus()
      get('latest').click()
      await view.flush()
      expect(atEnd()).toBe(true)
      expect(get('latest').hidden).toBe(true)
      expect(document.activeElement).toBe(articles().at(-1))
      await add(message('i'))
      expect(atEnd()).toBe(true)
      scroll(120)
      expect(text(get('latest'))).toBe('Jump to latest')
    })

    it('keeps the visible message in place when older ones load, and moves focus off the button', async () => {
      const load = vi.fn()
      await setup({ hasOlder: true, onLoadOlder: load })
      scroll(0)
      const place = top(0)
      expect(text(get('older'))).toBe('Load older messages')
      expect(get('older').hidden).toBe(false)
      get('older').focus()
      get('older').click()
      expect(load).toHaveBeenCalledOnce()
      await update({ loadingOlder: true })
      expect([get('older').getAttribute('aria-disabled'), text(get('older'))]).toEqual(['true', 'Loading older messages'])
      get('older').click()
      expect(load).toHaveBeenCalledOnce()
      expect(document.activeElement).toBe(get('older'))
      await update({ messages: [...many('x', 'y'), ...props.messages], loadingOlder: false, hasOlder: false })
      expect(top(2)).toBe(place)
      expect(get('older').hidden).toBe(true)
      expect(document.activeElement).toBe(get('viewport'))
      expect(announced()).toEqual(['2 older messages loaded'])
      expect(text(get('latest'))).toBe('Jump to latest')
    })

    it('keeps focus when there turn out to be no older messages', async () => {
      await setup({ hasOlder: true })
      get('older').focus()
      await update({ hasOlder: false })
      expect(document.activeElement).toBe(get('viewport'))
    })

    it('announces a streamed answer once, when it is complete', async () => {
      await setup()
      await add(message('q', 'When?', { side: 'end' }), message('f', '', { author: 'Assistant', status: 'streaming' }))
      expect(announced()).toEqual(['Assistant is writing'])
      for (const partial of ['The', 'The exam', 'The exam is']) await replace('f', { text: partial })
      expect(announced()).toEqual(['Assistant is writing'])
      await replace('f', { text: 'The exam is on Monday.', status: undefined })
      expect(announced()).toEqual(['Assistant is writing', 'Assistant: The exam is on Monday.'])
      await replace('f', { text: 'The exam is on Monday. Edited.' })
      expect(announced()).toHaveLength(2)
      expect(atEnd()).toBe(true)
    })

    it('announces a complete message and a failure, but not the reader\'s own messages', async () => {
      await setup()
      await add(message('f', 'Hello'), message('g', 'Mine', { author: 'Me', side: 'end', status: 'sending' }))
      expect(announced()).toEqual(['Olena: Hello'])
      await replace('g', { status: 'failed', statusText: 'No connection' })
      expect(announced()).toEqual(['Olena: Hello', 'Me: No connection'])
      vi.advanceTimersByTime(10_000)
      expect(announced()).toEqual([])
      await add(message('h', 'Offline', { author: 'Me', side: 'end', status: 'failed' }), message('i', '', { status: 'failed', statusText: 'Unavailable' }))
      expect(announced()).toEqual(['Me: Failed', 'Olena: Unavailable'])
    })

    it('goes to the reader\'s own message only with followOwn', async () => {
      await setup()
      scroll(120)
      await add(message('f', 'Mine', { side: 'end' }))
      expect(get('viewport').scrollTop).toBe(120)
      await update({ followOwn: true })
      await add(message('g', 'Mine too', { side: 'end' }))
      expect(atEnd()).toBe(true)
    })

    it('opens another conversation at its end without announcing it', async () => {
      await setup()
      scroll(120)
      await update({ messages: many('k', 'l', 'm', 'n', 'o', 'p') })
      expect(atEnd()).toBe(true)
      expect(announced()).toEqual([])
    })

    it('replaces every built-in string', async () => {
      await setup({
        messages: [message('a', 'Привіт', {
          status: 'sent', action: 'Копіювати', sources: [{ title: 'Правила', url: 'https://example.edu' }],
          labels: { sent: 'Надіслано', sources: 'Джерела', actions: 'Дії', newTab: 'нова вкладка', message: author => `Від: ${author}` },
        }), ...many('b', 'c', 'd', 'e')],
        hasOlder: true,
        labels: { messages: 'Повідомлення', latest: 'До останнього', newMessages: count => `Нових: ${count}`, loadOlder: 'Старіші', announcement: (author, body) => `${author} пише: ${body}` },
      })
      const first = articles()[0]!
      expect(first.getAttribute('aria-label')).toBe('Від: Olena')
      expect(text(first.querySelector('.chat-message-status'))).toBe('Надіслано')
      expect(first.querySelector('ol')!.getAttribute('aria-label')).toBe('Джерела')
      expect(text(first.querySelector('ol'))).toBe('1Правила (нова вкладка)')
      expect(first.querySelector('.chat-message-actions')!.getAttribute('aria-label')).toBe('Дії')
      expect(get('viewport').getAttribute('aria-label')).toBe('Повідомлення')
      expect(text(get('older'))).toBe('Старіші')
      scroll(100)
      expect(text(get('latest'))).toBe('До останнього')
      await add(message('f', 'Так'))
      expect(text(get('latest'))).toBe('Нових: 1')
      expect(announced()).toEqual(['Olena пише: Так'])
    })

    it('reads the first of many quick messages, then how many followed and the newest', async () => {
      await setup()
      await add(message('f', 'One'))
      await add(message('g', 'Two'))
      await add(message('h', 'Three'))
      await add(message('i', 'Mine', { side: 'end', status: 'failed', statusText: 'No connection' }))
      const quick = announced()
      expect([quick.length, quick[0], quick[1]]).toEqual([2, expect.stringContaining('One'), expect.stringContaining('No connection')])
      await vi.advanceTimersByTimeAsync(1000)
      await view.flush()
      expect(announced().slice(2)).toEqual(['2 new messages', expect.stringContaining('Three')])
    })
  })
}
