import { ChatMessageListController, chatLatestIcon, chatMessageListLabels, chatMessageView } from '@umstack/core'
import type {
  ChatMessageLabels,
  ChatMessageListLabels,
  ChatMessageListOptions,
  ChatMessageOptions,
  ChatMessageSource,
  ChatMessageSourceView,
  ChatMessageStatus,
} from '@umstack/core'
import '@umstack/core/css/chat-message'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export type { ChatMessageLabels, ChatMessageListLabels, ChatMessageListOptions, ChatMessageOptions, ChatMessageSource, ChatMessageStatus } from '@umstack/core'

const statuses = new Set<string>(['sending', 'sent', 'delivered', 'read', 'streaming', 'failed'])

function create<Tag extends keyof HTMLElementTagNameMap>(tag: Tag, name: string, attributes: Record<string, string> = {}): HTMLElementTagNameMap[Tag] {
  const element = document.createElement(tag)
  element.className = name
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value)
  return element
}

function createIcon(path: string): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  const attributes = {
    'aria-hidden': 'true', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
    'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
  }
  for (const [key, value] of Object.entries(attributes)) svg.setAttribute(key, value)
  const shape = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  shape.setAttribute('d', path)
  svg.append(shape)
  return svg
}

function createSource({ title, href, external }: ChatMessageSourceView, index: number, newTab: string): HTMLLIElement {
  const number = create('span', 'chat-message-source-number', { 'aria-hidden': 'true' })
  number.textContent = String(index + 1)
  const source = href ? create('a', 'chat-message-source', { href }) : create('span', 'chat-message-source')
  source.append(number, title)
  if (external) {
    source.setAttribute('target', '_blank')
    source.setAttribute('rel', 'noopener noreferrer')
    const note = create('span', 'chat-message-source-note')
    note.textContent = ` (${newTab})`
    source.append(note)
  }
  const item = document.createElement('li')
  item.append(source)
  return item
}

/**
 * One chat message. Children become the message body, except for slot="avatar" and slot="actions".
 * To stream an answer, update the text of your own child element rather than of this one.
 */
export class UmChatMessage extends HTMLElement {
  static observedAttributes = ['author', 'time', 'datetime', 'side', 'variant', 'status', 'status-text', 'continued']

  private main: HTMLElement | undefined
  private readonly avatar = create('div', 'chat-message-avatar', { 'aria-hidden': 'true' })
  private readonly author = create('span', 'chat-message-author', { dir: 'auto' })
  private readonly time = create('time', 'chat-message-time')
  private readonly body = create('div', 'chat-message-body', { dir: 'auto' })
  private readonly sourceList = create('div', 'chat-message-sources')
  private readonly statusLine = create('span', 'chat-message-status')
  private readonly actions = create('div', 'chat-message-actions', { role: 'group' })
  private observer: MutationObserver | undefined
  private stopI18n: (() => void) | undefined
  private listed: readonly ChatMessageSource[] | undefined
  private localized: Partial<ChatMessageLabels> | undefined

  get sources(): readonly ChatMessageSource[] | undefined { return this.listed }
  set sources(value: readonly ChatMessageSource[] | undefined) {
    this.listed = value
    this.patchSources()
  }
  get labels(): Partial<ChatMessageLabels> | undefined { return this.localized }
  set labels(value: Partial<ChatMessageLabels> | undefined) {
    this.localized = value
    this.patch()
    this.patchSources()
  }

  connectedCallback() {
    if (!this.main) this.build()
    this.observer?.disconnect()
    this.observer = new MutationObserver(() => this.adopt())
    this.observer.observe(this, { childList: true })
    this.stopI18n?.()
    this.stopI18n = observeElementI18n(this, () => {
      this.patch()
      this.patchSources()
    })
    this.adopt()
    this.patch()
    this.patchSources()
  }

  disconnectedCallback() {
    this.stopI18n?.()
    this.stopI18n = undefined
    this.observer?.disconnect()
  }

  attributeChangedCallback() { this.patch() }

  private build() {
    this.classList.add('chat-message')
    this.setAttribute('role', 'article')
    const header = create('div', 'chat-message-header')
    header.append(this.author, this.time)
    const footer = create('div', 'chat-message-footer')
    footer.append(this.statusLine, this.actions)
    this.main = create('div', 'chat-message-main')
    this.main.append(header, this.body, this.sourceList, footer)
    this.append(this.avatar, this.main)
    this.patchSources()
  }

  private adopt() {
    for (const node of [...this.childNodes]) {
      if (node === this.main || node === this.avatar) continue
      const slot = node instanceof Element ? node.getAttribute('slot') : null
      if (slot === 'avatar') this.avatar.append(node)
      else if (slot === 'actions') this.actions.append(node)
      // Indentation around the children would keep an empty body from counting as empty.
      else if (node instanceof Text && !node.data.trim()) node.remove()
      else this.body.append(node)
    }
  }

  private get status(): ChatMessageStatus | undefined {
    const value = this.getAttribute('status')
    return value !== null && statuses.has(value) ? value as ChatMessageStatus : undefined
  }

  private options(): ChatMessageOptions {
    return {
      author: this.getAttribute('author') ?? '',
      time: this.getAttribute('time') ?? undefined,
      side: this.getAttribute('side') === 'end' ? 'end' : 'start',
      variant: this.getAttribute('variant') === 'plain' ? 'plain' : 'bubble',
      status: this.status,
      statusText: this.getAttribute('status-text') ?? undefined,
      sources: this.listed,
      labels: this.localized,
      i18n: getElementI18n(this),
    }
  }

  private patch() {
    if (!this.main) return
    const { author, time, status } = this.options()
    const view = chatMessageView(this.options())
    this.setAttribute('aria-label', view.name)
    this.author.textContent = author
    this.time.textContent = time ?? ''
    this.time.hidden = !time
    const dateTime = this.getAttribute('datetime')
    if (dateTime === null) this.time.removeAttribute('datetime')
    else this.time.setAttribute('datetime', dateTime)
    this.actions.setAttribute('aria-label', view.labels.actions)

    this.statusLine.hidden = !status
    if (status) {
      const dots = create('span', 'chat-message-dots', { 'aria-hidden': 'true' })
      dots.append(...Array.from({ length: 3 }, () => document.createElement('span')))
      this.statusLine.replaceChildren(view.statusIcon ? createIcon(view.statusIcon) : dots, view.statusText ?? '')
    }
    this.dataset.side = view.side
    this.dataset.variant = view.variant
    this.toggleAttribute('data-continued', this.hasAttribute('continued'))
    // Last, because a list announces the message as soon as this changes.
    if (status) this.dataset.status = status
    else delete this.dataset.status
  }

  private patchSources() {
    const { sources, labels } = chatMessageView(this.options())
    this.sourceList.hidden = sources.length === 0
    const label = create('span', 'chat-message-sources-label', { 'aria-hidden': 'true' })
    label.textContent = labels.sources
    const list = document.createElement('ol')
    list.setAttribute('role', 'list')
    list.setAttribute('aria-label', labels.sources)
    list.append(...sources.map((source, index) => createSource(source, index, labels.newTab)))
    this.sourceList.replaceChildren(label, list)
  }
}

/** Messages are um-chat-message children, oldest first. Fires um-load-older when the reader asks for older ones. */
export class UmChatMessageList extends HTMLElement {
  static observedAttributes = ['label', 'aria-labelledby', 'has-older', 'loading-older']

  private root: HTMLElement | undefined
  private readonly viewport = create('div', 'chat-message-list-viewport', { role: 'group', tabindex: '0' })
  private readonly older = create('button', 'chat-message-list-older', { type: 'button' })
  private readonly items = create('div', 'chat-message-list-items')
  private controller: ChatMessageListController | undefined
  private observer: MutationObserver | undefined
  private stopI18n: (() => void) | undefined
  private localized: Partial<ChatMessageListLabels> | undefined

  get labels(): Partial<ChatMessageListLabels> | undefined { return this.localized }
  set labels(value: Partial<ChatMessageListLabels> | undefined) {
    this.localized = value
    this.patch()
  }

  connectedCallback() {
    if (!this.root) this.build()
    this.observer?.disconnect()
    this.observer = new MutationObserver(() => this.adopt())
    this.observer.observe(this, { childList: true })
    this.stopI18n?.()
    this.stopI18n = observeElementI18n(this, () => this.patch())
    this.adopt()
    this.patch()
    this.controller!.connect()
  }

  disconnectedCallback() {
    this.stopI18n?.()
    this.stopI18n = undefined
    this.observer?.disconnect()
    this.controller?.disconnect()
  }

  attributeChangedCallback() { this.patch() }

  /** Children added to the element itself go to the end. */
  private adopt() {
    for (const node of [...this.childNodes]) if (node !== this.root) this.items.append(node)
  }

  /** Add older messages above the ones already shown. */
  prependMessages(...messages: Node[]) { this.items.prepend(...messages) }

  private build() {
    this.viewport.append(this.older, this.items)
    const latest = create('button', 'chat-message-list-latest', { type: 'button', hidden: '' })
    latest.append(createIcon(chatLatestIcon), document.createElement('span'))
    this.root = create('section', 'chat-message-list')
    this.root.append(this.viewport, latest, create('div', 'chat-message-list-status', { 'aria-live': 'polite' }))
    this.append(this.root)
    this.controller = new ChatMessageListController(this.root, () => this.options())
  }

  private options(): ChatMessageListOptions {
    return {
      label: this.getAttribute('label') ?? '',
      hasOlder: this.hasAttribute('has-older'),
      loadingOlder: this.hasAttribute('loading-older'),
      followOwn: this.hasAttribute('follow-own'),
      disableAnimation: this.hasAttribute('disable-animation'),
      labels: this.localized,
      i18n: getElementI18n(this),
      onLoadOlder: () => { this.dispatchEvent(new CustomEvent('um-load-older', { bubbles: true, composed: true })) },
    }
  }

  private patch() {
    if (!this.root) return
    for (const [target, source] of [['aria-label', 'label'], ['aria-labelledby', 'aria-labelledby']] as const) {
      const value = this.getAttribute(source)
      if (value === null) this.root.removeAttribute(target)
      else this.root.setAttribute(target, value)
    }
    const { hasOlder, loadingOlder } = this.options()
    const labels = chatMessageListLabels(this.localized, getElementI18n(this))
    this.viewport.setAttribute('aria-label', labels.messages)
    this.older.textContent = loadingOlder ? labels.loadingOlder : labels.loadOlder
    this.older.hidden = !hasOlder
    if (loadingOlder) this.older.setAttribute('aria-disabled', 'true')
    else this.older.removeAttribute('aria-disabled')
    this.controller?.sync()
  }
}
