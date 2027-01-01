import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ChatMessageListController, chatMessageView } from '../chat-message.js'
import { createI18nContext } from '../i18n/context.js'
import { uk } from '../locales/uk.js'
import type { ChatMessageListOptions } from '../chat-message.js'
import { stubChatLayout } from './chat-message-layout.js'
import type { ChatLayout } from './chat-message-layout.js'

describe('chatMessageView', () => {
  it('turns only web addresses into links', () => {
    const links = (...urls: string[]) => chatMessageView({ author: 'A', sources: urls.map(url => ({ title: 'T', url })) }).sources
      .map(({ href, external }) => [href, external])
    expect(links('https://a.edu', '//b.edu/x', '/local', 'page?q=1', '#part')).toEqual([
      ['https://a.edu', true], ['//b.edu/x', true], ['/local', false], ['page?q=1', false], ['#part', false],
    ])
    expect(links('javascript:alert(1)', 'JAVA\tSCRIPT:alert(1)', 'data:text/html,x', 'vbscript:x', 'blob:https://a.edu/1', 'https://', ' '))
      .toEqual(Array(7).fill([undefined, false]))
  })
})

describe('ChatMessageListController', () => {
  let layout: ChatLayout
  let controller: ChatMessageListController | undefined
  let options: ChatMessageListOptions
  let root: HTMLElement
  let viewport: HTMLElement
  let items: HTMLElement
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    layout = stubChatLayout()
    options = { label: 'Chat' }
  })
  afterEach(() => {
    controller?.disconnect()
    document.body.replaceChildren()
    layout.restore()
    vi.useRealTimers()
  })

  const create = (body: string, { author = 'Olena', status = '' } = {}) => {
    const message = document.createElement('article')
    message.className = 'chat-message'
    if (status) message.dataset.status = status
    message.innerHTML = `<span class="chat-message-author">${author}</span><div class="chat-message-body">${body}</div>`
    return message
  }
  const mount = async (count: number) => {
    document.body.innerHTML = `<section class="chat-message-list">
      <div class="chat-message-list-viewport" tabindex="0"><button class="chat-message-list-older" hidden></button><div class="chat-message-list-items"></div></div>
      <button class="chat-message-list-latest" hidden><span></span></button><div class="chat-message-list-status"></div></section>`
    root = document.querySelector('section')!
    viewport = root.querySelector('.chat-message-list-viewport')!
    items = root.querySelector('.chat-message-list-items')!
    items.append(...Array.from({ length: count }, (_, index) => create(`Text ${index}`)))
    controller = new ChatMessageListController(root, () => options)
    controller.connect()
    await Promise.resolve()
  }
  const scroll = (top: number) => { viewport.scrollTop = top; viewport.dispatchEvent(new Event('scroll')) }
  const end = () => viewport.scrollHeight - viewport.clientHeight
  const announced = () => [...root.querySelector('.chat-message-list-status')!.children].map(line => line.textContent)

  it('stops following after a small move up and resumes near the end', async () => {
    await mount(5)
    scroll(end() - 10)
    const held = viewport.scrollTop
    items.append(create('More'))
    await Promise.resolve()
    expect(viewport.scrollTop).toBe(held)
    scroll(end() - 200)
    scroll(end() - 20)
    items.append(create('Even more'))
    await Promise.resolve()
    expect(viewport.scrollTop).toBe(end())
  })

  it('keeps following when text arrives just before a scroll ends', async () => {
    await mount(5)
    items.lastElementChild!.querySelector('.chat-message-body')!.textContent = 'x'.repeat(200)
    viewport.dispatchEvent(new Event('scrollend'))
    layout.resize()
    expect(viewport.scrollTop).toBe(end())
  })

  it('looks at every message only when a change needs it', async () => {
    await mount(5)
    const scan = vi.spyOn(items, 'querySelectorAll')
    items.lastElementChild!.querySelector('.chat-message-body')!.append(' more')
    await Promise.resolve()
    items.append(create('New'))
    controller!.sync()
    ;(items.children[2] as HTMLElement).dataset.status = 'failed'
    await Promise.resolve()
    expect(scan).not.toHaveBeenCalled()
    expect(announced()).toHaveLength(2)
    items.children[1]!.remove()
    await Promise.resolve()
    expect(scan).toHaveBeenCalled()
    items.append(create('After a removal'))
    await Promise.resolve()
    vi.advanceTimersByTime(1000)
    expect(announced()).toHaveLength(3)
  })

  it('keeps a message that arrived while the announcement of another one failed', async () => {
    await mount(3)
    options = { label: 'Chat', labels: { announcement: () => { throw new Error('label') } } }
    ;(items.children[0] as HTMLElement).dataset.status = 'failed'
    items.append(create('Same batch'))
    expect(() => controller!.sync()).toThrow('label')
    options = { label: 'Chat' }
    controller!.sync()
    items.append(create('Later'))
    controller!.sync()
    expect(announced()).toEqual(['Olena: Later'])
  })

  it('announces a message once when a label adds it and syncs again', async () => {
    await mount(3)
    options = { label: 'Chat', labels: { announcement: (_, text) => {
      if (!text) {
        items.append(create('Second'))
        controller!.sync()
      }
      return text || 'Failed'
    } } }
    ;(items.children[0] as HTMLElement).dataset.status = 'failed'
    items.append(create('First'))
    controller!.sync()
    options = { label: 'Chat' }
    // Messages that follow another one wait for their turn.
    vi.advanceTimersByTime(1000)
    items.append(create('Third'))
    await Promise.resolve()
    vi.advanceTimersByTime(1000)
    expect(announced().sort()).toEqual(['Failed', 'First', 'Olena: Third', 'Second'])
  })

  it('announces a new message in the language of its context', async () => {
    await mount(3)
    options = { label: 'Chat', i18n: createI18nContext({ locale: 'uk', messages: { 'chat.writing': '{author} пише' } }) }
    items.append(create('', { status: 'streaming' }))
    await Promise.resolve()
    expect(announced()).toEqual(['Olena пише'])
  })

  it('counts messages that arrive quickly in the language of its context, also after that changes', async () => {
    await mount(1)
    options = { ...options, i18n: createI18nContext({ locale: 'uk', locales: uk }) }
    items.append(create('Перше'))
    controller!.sync()
    items.append(create('Друге'))
    controller!.sync()
    items.append(create('Третє'))
    controller!.sync()
    vi.advanceTimersByTime(1000)
    expect(announced()).toEqual(['Olena: Перше', '2 нові повідомлення', 'Olena: Третє'])

    items.append(create('Four'), create('Five'))
    controller!.sync()
    options = { ...options, i18n: createI18nContext({ locale: 'en' }) }
    vi.advanceTimersByTime(1000)
    expect(announced().slice(3)).toEqual(['2 new messages', 'Olena: Five'])
  })

  it('finds later what it could not read because the options failed once', async () => {
    await mount(3)
    const { labels } = options
    Object.defineProperty(options, 'labels', { configurable: true, get() { throw new Error('options') } })
    items.append(create('Waiting'))
    expect(() => controller!.sync()).toThrow('options')
    Object.defineProperty(options, 'labels', { value: labels })
    controller!.sync()
    expect(announced()).toEqual(['Olena: Waiting'])
  })

  it('finds an element that became a message by its class, once it is asked to look', async () => {
    await mount(3)
    const late = create('Late')
    late.className = ''
    items.append(late)
    await Promise.resolve()
    late.className = 'chat-message'
    controller!.sync()
    expect(announced()).toEqual(['Olena: Late'])
    late.className = ''
    await Promise.resolve()
    late.className = 'chat-message'
    await Promise.resolve()
    expect(announced()).toEqual(['Olena: Late'])
  })

  it('adds up slow moves that are a pixel each', async () => {
    await mount(5)
    for (let step = 0; step < 5; step++) scroll(viewport.scrollTop - 1)
    const held = viewport.scrollTop
    items.append(create('More'))
    await Promise.resolve()
    expect(viewport.scrollTop).toBe(held)
  })

  it('keeps a move whose scroll event has not fired yet', async () => {
    await mount(8)
    viewport.scrollTop = 200
    controller!.sync()
    expect(viewport.scrollTop).toBe(200)
    viewport.scrollTop = 350
    items.prepend(create('Older'))
    await Promise.resolve()
    expect(viewport.scrollTop).toBe(350 + 105)
  })

  it('stops following when the way to the end is interrupted', async () => {
    await mount(8)
    scroll(0)
    vi.spyOn(viewport, 'scrollTo').mockImplementation(() => {})
    const latest = root.querySelector<HTMLElement>('.chat-message-list-latest')!
    latest.click()
    scroll(150)
    expect(latest.hidden).toBe(true)
    viewport.dispatchEvent(new Event('scrollend'))
    expect(latest.hidden).toBe(false)
    items.append(create('More'))
    await Promise.resolve()
    expect(viewport.scrollTop).toBe(150)
  })

  it('does not take a clamped or late scroll event for the reader', async () => {
    await mount(5)
    items.lastElementChild!.querySelector('.chat-message-body')!.textContent = 'Longer text that arrived before the event'
    viewport.dispatchEvent(new Event('scroll'))
    layout.resize()
    expect(viewport.scrollTop).toBe(end())
    items.lastElementChild!.remove()
    viewport.dispatchEvent(new Event('scroll'))
    await Promise.resolve()
    items.append(create('Next'))
    await Promise.resolve()
    expect(viewport.scrollTop).toBe(end())
  })

  it('keeps the end in view when the visible area shrinks or returns from hidden', async () => {
    await mount(5)
    layout.height = 150
    viewport.dispatchEvent(new Event('scroll'))
    expect(viewport.scrollTop).toBe(end())
    layout.height = 0
    layout.resize()
    layout.height = 300
    viewport.scrollTop = 0
    viewport.dispatchEvent(new Event('scroll'))
    expect(viewport.scrollTop).toBe(end())
  })

  it('returns a reader who was further up to the same message after hiding', async () => {
    await mount(8)
    scroll(250)
    layout.height = 0
    layout.resize()
    items.prepend(create('Older'))
    await Promise.resolve()
    layout.height = 300
    viewport.scrollTop = 0
    layout.resize()
    expect(viewport.scrollTop).toBe(250 + 105)
  })

  it('treats a first batch as history and a single first message as new', async () => {
    await mount(0)
    items.append(create('One'), create('Two'))
    await Promise.resolve()
    expect(announced()).toEqual([])
    controller!.disconnect()
    await mount(0)
    items.append(create('Welcome'))
    await Promise.resolve()
    expect(announced()).toEqual(['Olena: Welcome'])
  })

  it('reads paragraphs apart and leaves out hidden text and buttons', async () => {
    await mount(1)
    items.append(create('<p>First.</p><p>Se<b>co</b>nd.</p><button>Copy</button><span aria-hidden="true">x</span><img alt="A map">'))
    await Promise.resolve()
    expect(announced()).toEqual(['Olena: First. Second. A map'])
  })

  it('announces nothing for what changed while disconnected, and keeps the position', async () => {
    await mount(6)
    scroll(200)
    controller!.disconnect()
    items.append(create('Missed'))
    viewport.scrollTop = 0
    controller!.connect()
    await Promise.resolve()
    expect(announced()).toEqual([])
    expect(viewport.scrollTop).toBe(200)
    items.append(create('Seen'))
    await Promise.resolve()
    expect(announced()).toEqual(['Olena: Seen'])
  })

  it('scrolls smoothly unless animation is off or motion is reduced', async () => {
    await mount(5)
    const scrollTo = vi.spyOn(viewport, 'scrollTo')
    const latest = root.querySelector<HTMLElement>('.chat-message-list-latest')!
    const press = () => { scroll(0); latest.click(); return scrollTo.mock.lastCall as unknown as [ScrollToOptions] }
    expect(press()[0].behavior).toBe('smooth')
    options = { label: 'Chat', disableAnimation: true }
    expect(press()[0].behavior).toBe('instant')
  })
})
