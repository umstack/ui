import { liveStatusInterval } from './live-status.js'
import { observeElementSize } from './element-size.js'
import type { I18nContextValue } from './i18n/context.js'
import { createMediaQuery, reducedMotionQuery } from './media-query.js'
import { safeLink } from './safe-link.js'

export type ChatMessageStatus = 'sending' | 'sent' | 'delivered' | 'read' | 'streaming' | 'failed'

export interface ChatMessageSource {
  title: string
  /** Only http, https, and relative addresses become links. Anything else shows the title as text. */
  url?: string
}

/** Every string a message shows by itself. Override entries to localize it. */
export interface ChatMessageLabels {
  /** Names the message for assistive technology. */
  message: (author: string, time: string | undefined) => string
  sending: string
  sent: string
  delivered: string
  read: string
  streaming: string
  failed: string
  sources: string
  /** Names the group of message actions. */
  actions: string
  /** Added to the name of a source that leaves the site. */
  newTab: string
}

export interface ChatMessageOptions {
  author: string
  /** Ready text, such as "10:24" or "Yesterday". */
  time?: string
  /** Machine-readable form of the time. */
  dateTime?: string
  /** Use end for the reader's own messages. Defaults to start. */
  side?: 'start' | 'end'
  /** Plain drops the bubble and uses the full width, for long answers. Defaults to bubble. */
  variant?: 'bubble' | 'plain'
  /** Streaming marks an answer that is still being written. */
  status?: ChatMessageStatus
  /** Replaces the text of the status, for example with the reason of a failure. */
  statusText?: string
  /** Hides the author, time, and avatar of a message that continues the one above. */
  continued?: boolean
  sources?: readonly ChatMessageSource[]
  labels?: Partial<ChatMessageLabels>
  i18n?: I18nContextValue
}

const defaultMessageLabels: ChatMessageLabels = {
  message: (author, time) => time ? `${author}, ${time}` : author,
  sending: 'Sending',
  sent: 'Sent',
  delivered: 'Delivered',
  read: 'Read',
  streaming: 'Writing',
  failed: 'Failed',
  sources: 'Sources',
  actions: 'Message actions',
  newTab: 'opens in a new tab',
}

const check = 'm5 12.5 4.5 4.5L19 7.5'
const doubleCheck = 'm2 12.5 4.5 4.5L16 7.5M12 16.5l.5.5L22 7.5'
const statusIcons: Record<ChatMessageStatus, string | undefined> = {
  sending: 'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
  sent: check,
  delivered: doubleCheck,
  read: doubleCheck,
  // Three animated dots, drawn in CSS.
  streaming: undefined,
  failed: 'M12 8v5M12 16.5v.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
}

export interface ChatMessageSourceView {
  title: string
  /** Undefined when the address is missing or unsafe. */
  href: string | undefined
  /** Leaves the site, so it opens in a new tab and an unfinished answer survives. */
  external: boolean
}

/** Sources often come from a model or a search index, so their addresses are not trusted. */
function sourceView({ title, url }: ChatMessageSource): ChatMessageSourceView {
  const link = safeLink(url)
  return { title, href: link?.href, external: link?.external ?? false }
}

export interface ChatMessageView {
  labels: ChatMessageLabels
  /** Accessible name of the article. */
  name: string
  side: 'start' | 'end'
  variant: 'bubble' | 'plain'
  statusText: string | undefined
  /** SVG path data. Undefined while streaming, which shows dots. */
  statusIcon: string | undefined
  sources: ChatMessageSourceView[]
}

/** Everything an adapter renders for one message, apart from the content its owner passes in. */
export function chatMessageView(options: ChatMessageOptions): ChatMessageView {
  const { i18n } = options
  const labels: ChatMessageLabels = !i18n
    ? { ...defaultMessageLabels, ...options.labels }
    : {
        message: options.labels?.message ?? defaultMessageLabels.message,
        sending: options.labels?.sending ?? i18n.t('chat.sending', defaultMessageLabels.sending),
        sent: options.labels?.sent ?? i18n.t('chat.sent', defaultMessageLabels.sent),
        delivered: options.labels?.delivered ?? i18n.t('chat.delivered', defaultMessageLabels.delivered),
        read: options.labels?.read ?? i18n.t('chat.read', defaultMessageLabels.read),
        streaming: options.labels?.streaming ?? i18n.t('chat.streaming', defaultMessageLabels.streaming),
        failed: options.labels?.failed ?? i18n.t('chat.failed', defaultMessageLabels.failed),
        sources: options.labels?.sources ?? i18n.t('chat.sources', defaultMessageLabels.sources),
        actions: options.labels?.actions ?? i18n.t('chat.actions', defaultMessageLabels.actions),
        newTab: options.labels?.newTab ?? i18n.t('chat.newTab', defaultMessageLabels.newTab),
      }
  const { status } = options
  return {
    labels,
    name: labels.message(options.author, options.time),
    side: options.side ?? 'start',
    variant: options.variant ?? 'bubble',
    statusText: status && (options.statusText || labels[status]),
    statusIcon: status && statusIcons[status],
    sources: (options.sources ?? []).map(sourceView),
  }
}

/** Every string the list shows or announces. Override entries to localize it. */
export interface ChatMessageListLabels {
  /** Name of the scrollable area. */
  messages: string
  /** Button shown while the reader is away from the newest message. */
  latest: string
  /** The same button when messages arrived in the meantime. */
  newMessages: (count: number) => string
  loadOlder: string
  loadingOlder: string
  /** Announced when messages appear above. */
  olderLoaded: (count: number) => string
  /** Announced when an answer starts. Return an empty string to say nothing. */
  writing: (author: string) => string
  /** Announced once for each complete message from someone else. */
  announcement: (author: string, text: string) => string
}

export interface ChatMessageListOptions {
  /** Names the region, for example "Chat with the dean's office". */
  label: string
  /** Shows a button above the messages that asks for older ones. */
  hasOlder?: boolean
  /** Keeps that button in place but busy. */
  loadingOlder?: boolean
  onLoadOlder?: () => void
  /** Also goes to the end when the reader sends a message (side="end") from further up. Off by default. */
  followOwn?: boolean
  /** Jumps to the newest message without smooth scrolling. */
  disableAnimation?: boolean
  labels?: Partial<ChatMessageListLabels>
  i18n?: I18nContextValue
}

const defaultListLabels: ChatMessageListLabels = {
  messages: 'Messages',
  latest: 'Jump to latest',
  newMessages: count => count === 1 ? '1 new message' : `${count} new messages`,
  loadOlder: 'Load older messages',
  loadingOlder: 'Loading older messages',
  olderLoaded: count => count === 1 ? '1 older message loaded' : `${count} older messages loaded`,
  writing: author => `${author} is writing`,
  announcement: (author, text) => `${author}: ${text}`,
}

export function chatMessageListLabels(
  labels?: Partial<ChatMessageListLabels>,
  i18n?: I18nContextValue,
): ChatMessageListLabels {
  if (!i18n) return { ...defaultListLabels, ...labels }
  return {
    messages: labels?.messages ?? i18n.t('chat.messages', defaultListLabels.messages),
    latest: labels?.latest ?? i18n.t('chat.latest', defaultListLabels.latest),
    newMessages: labels?.newMessages ?? (count => i18n.t('chat.newMessages', { one: '1 new message', other: '{count} new messages' }, { count })),
    loadOlder: labels?.loadOlder ?? i18n.t('chat.loadOlder', defaultListLabels.loadOlder),
    loadingOlder: labels?.loadingOlder ?? i18n.t('chat.loadingOlder', defaultListLabels.loadingOlder),
    olderLoaded: labels?.olderLoaded ?? (count => i18n.t('chat.olderLoaded', { one: '1 older message loaded', other: '{count} older messages loaded' }, { count })),
    writing: labels?.writing ?? (author => i18n.t('chat.writing', '{author} is writing', { author })),
    announcement: labels?.announcement ?? defaultListLabels.announcement,
  }
}

export const chatLatestIcon = 'M12 5v14M6 13l6 6 6-6'

const block = /^(?:address|article|aside|blockquote|br|dd|div|dl|dt|figcaption|figure|h[1-6]|hr|li|ol|p|pre|section|table|td|th|tr|ul)$/
const unspoken = 'button, script, style, template, [hidden], [aria-hidden="true"]'

function collectText(node: Node, parts: string[]): void {
  if (node instanceof Text) { parts.push(node.data); return }
  if (!(node instanceof Element) || node.matches(unspoken)) return
  if (node instanceof HTMLImageElement) { parts.push(node.alt); return }
  // Without a space, the end of one paragraph would join the start of the next.
  const separate = block.test(node.localName)
  if (separate) parts.push(' ')
  node.childNodes.forEach(child => collectText(child, parts))
  if (separate) parts.push(' ')
}

function spokenText(element: Element | null): string {
  const parts: string[] = []
  if (element) collectText(element, parts)
  return parts.join('').replace(/\s+/g, ' ').trim()
}

function holdsMessage(node: Node): node is Element {
  return node instanceof Element && (node.matches('.chat-message') || node.querySelector('.chat-message') !== null)
}

/** A reader this close to the end who scrolls down counts as back at the newest message. */
const nearEnd = 24
/** Announcements leave the page after this, so that nobody reads them twice. */
const announcementLife = 10_000

/**
 * Drives the scrolling and announcements of a message list. The adapter renders the region,
 * viewport, buttons, and messages; this controller owns the scroll position, the text and
 * visibility of the "latest" button, and the contents of the live region.
 * State survives disconnect() and connect().
 */
export class ChatMessageListController {
  /** Whether new text keeps the end in view. */
  private following = true
  /** First visible message and its distance from the top edge, kept while the reader is further up. */
  private anchor: { message: HTMLElement; top: number } | undefined
  private lastTop = 0
  private height = 0
  /** Where a smooth scroll to the end is heading. New text ends it early with a jump. */
  private glideTo: number | undefined
  private messages: HTMLElement[] = []
  private known = new Map<HTMLElement, string | null>()
  private readonly unseen = new Set<HTMLElement>()
  /** Messages found while connecting are history, not news. */
  private connecting = false
  private listeners: AbortController | undefined
  private observer: MutationObserver | undefined
  /** A callback threw, or a class changed: the next look has to be at every message. */
  private unfinished = false
  private cleanup: (() => void)[] = []
  private readonly timers = new Set<ReturnType<typeof setTimeout>>()
  /** Runs for a while after each spoken message. Set while `held` collects what follows it. */
  private pause: ReturnType<typeof setTimeout> | undefined
  private held: { line: string; message: boolean }[] = []
  private readonly viewport: HTMLElement
  private readonly items: HTMLElement
  private readonly status: HTMLElement
  private readonly latest: HTMLElement
  private readonly motion = createMediaQuery(reducedMotionQuery)

  /** Construct after the markup exists; the parts must stay the same elements. */
  constructor(
    private readonly root: HTMLElement,
    private readonly options: () => ChatMessageListOptions,
  ) {
    this.viewport = this.part('viewport')
    this.items = this.part('items')
    this.status = this.part('status')
    this.latest = this.part('latest')
  }

  connect(): void {
    this.disconnect()
    const listeners = this.listeners = new AbortController()
    const { signal } = listeners
    this.root.addEventListener('click', event => this.click(event), { signal })
    this.viewport.addEventListener('scroll', () => this.scrolled(), { signal, passive: true })
    this.viewport.addEventListener('scrollend', () => this.arrived(), { signal })
    const observer = this.observer = new MutationObserver(records => {
      // A class can make a message, which only counts once there is another reason to look.
      if (records.every(({ attributeName }) => attributeName === 'class')) this.unfinished ||= !this.changes(records)
      else this.update(records)
    })
    observer.observe(this.items, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-status', 'class'] })
    this.cleanup = [
      () => { observer.disconnect(); this.observer = undefined },
      // Streamed text, loaded images, an on-screen keyboard, and lists revealed inside a tab or dialog.
      observeElementSize(this.items, () => this.settle()),
      observeElementSize(this.viewport, () => this.settle()),
    ]
    this.connecting = true
    this.sync()
    // Custom elements inside the list can finish connecting after it.
    queueMicrotask(() => {
      if (this.listeners !== listeners) return
      this.sync()
      this.connecting = false
    })
  }

  disconnect(): void {
    this.listeners?.abort()
    this.listeners = undefined
    this.cleanup.splice(0).forEach(run => run())
    this.timers.forEach(clearTimeout)
    this.timers.clear()
    this.known.clear()
    this.unseen.clear()
    this.messages = []
    clearTimeout(this.pause)
    this.pause = undefined
    this.held = []
    this.status.replaceChildren()
    // Moving the element in the document resets its scroll position, which is not the reader either.
    this.height = 0
  }

  /** Apply the current options and messages. Call after every render. */
  sync(): void { this.update(this.observer?.takeRecords() ?? []) }

  /** `records` hold every change since the last look. */
  private update(records: readonly MutationRecord[]): void {
    if (!this.listeners) return
    const changes = this.unfinished ? undefined : this.changes(records)
    if (!changes || changes.length) {
      this.unfinished = true
      const { followOwn, labels: overrides, i18n } = this.options()
      const labels = chatMessageListLabels(overrides, i18n)
      // Options that synced by themselves have used these changes already. A look at every message is always right.
      if (changes && this.unfinished) this.trackChanges(changes, followOwn, labels)
      else this.track(followOwn, labels)
      this.unfinished = false
    }
    this.settle()
    const { activeElement } = document
    if (activeElement instanceof HTMLElement && activeElement.hidden && activeElement === this.part('older')) this.focusViewport()
  }

  private part(name: string): HTMLElement {
    return this.root.querySelector<HTMLElement>(`.chat-message-list-${name}`)!
  }

  /**
   * Streamed text, new messages at the end, and one changed status are the usual changes, and none of them needs
   * a look at every message. Returns those messages, or `undefined` after anything else.
   */
  private changes(records: readonly MutationRecord[]): HTMLElement[] | undefined {
    if (this.connecting || !this.messages.length) return
    const { known, items } = this
    const added = new Set<Node>()
    const touched = new Set<HTMLElement>()
    for (const { target, addedNodes, removedNodes } of records) {
      if (target instanceof HTMLElement && target !== items) {
        // It is no message any more, or became one by its class or an upgrade.
        const message = target.closest<HTMLElement>('.chat-message')
        if (message) touched.add(message)
        if (message !== target && known.has(target)) return
      }
      if ([...removedNodes].some(holdsMessage)) return
      for (const node of addedNodes) {
        if (!holdsMessage(node)) continue
        if (node.parentNode !== items || node.querySelector('.chat-message')) return
        added.add(node)
      }
    }
    const changed: HTMLElement[] = []
    for (const message of touched) {
      const status = known.get(message)
      if (added.has(message) || status === (message.dataset.status ?? null)) continue
      if (status === undefined || changed.length) return
      changed.push(message)
    }
    for (let node = added.size ? this.messages.at(-1)!.nextElementSibling : null; node; node = node.nextElementSibling) {
      if (!(node instanceof HTMLElement) || !added.delete(node)) return
      changed.push(node)
    }
    return added.size ? undefined : changed
  }

  /** Remembers everything before the first label is asked for, because a label may throw or sync again. */
  private trackChanges(changed: readonly HTMLElement[], followOwn: boolean | undefined, labels: ChatMessageListLabels): void {
    const { known } = this
    const before = changed.map(message => known.get(message))
    this.messages.push(...changed.filter(message => !known.has(message)))
    for (const message of changed) known.set(message, message.dataset.status ?? null)
    changed.forEach((message, index) => this.announceChange(message, before[index], followOwn, labels))
  }

  private track(followOwn: boolean | undefined, labels: ChatMessageListLabels): void {
    const previous = this.known
    const messages = this.messages = [...this.items.querySelectorAll<HTMLElement>('.chat-message')]
    const known = new Map<HTMLElement, string | null>()
    for (const message of messages) known.set(message, message.dataset.status ?? null)
    this.known = known
    for (const message of this.unseen) if (!known.has(message)) this.unseen.delete(message)

    if (this.connecting) return
    let lastKept = messages.length - 1
    while (lastKept >= 0 && !previous.has(messages[lastKept]!)) lastKept--
    // Another conversation, or the first batch of this one. One message in an empty list is a new message.
    if (lastKept === -1 && (previous.size > 0 || messages.length !== 1)) {
      this.following = true
      return
    }

    let older = 0
    messages.forEach((message, index) => {
      const before = previous.get(message)
      if (before === undefined && index < lastKept) older++
      else this.announceChange(message, before, followOwn, labels)
    })
    if (!older) return
    this.announce(labels.olderLoaded(older))
    // The button is about to scroll out of view, and the last batch hides it.
    if (document.activeElement?.closest('.chat-message-list-older')) this.focusViewport()
  }

  /** `before` is the status it had, `null` for none, and `undefined` for a new message. */
  private announceChange(message: HTMLElement, before: string | null | undefined, followOwn: boolean | undefined, labels: ChatMessageListLabels): void {
    const { status } = message.dataset
    if (before === undefined) this.announceNew(message, followOwn, labels)
    else if (before !== (status ?? null)) this.announceStatus(message, before, status, labels)
  }

  private announceNew(message: HTMLElement, followOwn: boolean | undefined, labels: ChatMessageListLabels): void {
    const { side, status } = message.dataset
    if (side === 'end') {
      if (followOwn) this.following = true
    } else {
      if (!this.following) this.unseen.add(message)
      if (status === 'streaming') this.speak(labels.writing(this.author(message)), false)
      else this.announceMessage(message, labels)
    }
    if (status === 'failed') this.announceFailure(message, labels)
  }

  private announceStatus(message: HTMLElement, before: string | null, status: string | undefined, labels: ChatMessageListLabels): void {
    if (status === 'streaming') this.speak(labels.writing(this.author(message)), false)
    else if (before === 'streaming') this.announceMessage(message, labels)
    if (status === 'failed') this.announceFailure(message, labels)
  }

  private announceFailure(message: HTMLElement, labels: ChatMessageListLabels): void {
    this.announce(labels.announcement(this.author(message), spokenText(message.querySelector('.chat-message-status'))))
  }

  private announceMessage(message: HTMLElement, labels: ChatMessageListLabels): void {
    const text = spokenText(message.querySelector('.chat-message-body'))
    if (text) this.speak(labels.announcement(this.author(message), text), true)
  }

  /**
   * In a busy chat, reading every message would leave the listener far behind. Messages that follow another one
   * quickly are counted, and the newest is read in full. Failures and answers to the reader's own actions never wait.
   */
  private speak(line: string, message: boolean): void {
    if (!line) return
    if (this.pause !== undefined) {
      this.held.push({ line, message })
      return
    }
    this.announce(line)
    if (message) this.startPause()
  }

  private startPause(): void {
    this.pause = setTimeout(() => {
      this.pause = undefined
      const { held } = this
      if (!held.length) return
      this.held = []
      const messages = held.filter(({ message }) => message)
      if (messages.length > 1) {
        const { labels, i18n } = this.options()
        this.announce(chatMessageListLabels(labels, i18n).newMessages(messages.length))
      }
      if (messages.length) {
        this.announce(messages.at(-1)!.line)
        this.startPause()
      }
      const last = held.at(-1)!
      if (!last.message) this.announce(last.line)
    }, liveStatusInterval)
  }

  private author(message: HTMLElement): string {
    return message.querySelector('.chat-message-author')?.textContent?.trim() ?? ''
  }

  private announce(text: string): void {
    if (!text) return
    // One element per announcement, so that two messages in a row are both spoken.
    const line = document.createElement('div')
    line.textContent = text
    this.status.append(line)
    const timer = setTimeout(() => { this.timers.delete(timer); line.remove() }, announcementLife)
    this.timers.add(timer)
  }

  private get distance(): number {
    const { scrollHeight, clientHeight, scrollTop } = this.viewport
    return scrollHeight - clientHeight - scrollTop
  }

  /** Put the reader back where they were after the content or the viewport changed size. */
  private settle(): void {
    const { viewport } = this
    const resized = viewport.clientHeight !== this.height
    this.height = viewport.clientHeight
    // Hidden: there is no layout to measure, and the position returns with the next size change.
    if (!this.height) return
    // A scroll event can still be on its way, for example after a jump to a message or a focused link.
    if (!resized) this.readMove()
    const { anchor } = this
    if (this.following) {
      this.glideTo = undefined
      viewport.scrollTop = viewport.scrollHeight
    } else if (anchor && viewport.contains(anchor.message)) {
      const moved = this.topOf(anchor.message) - anchor.top
      if (Math.abs(moved) >= 0.5) viewport.scrollTop += moved
    }
    this.following ||= this.distance <= 1
    this.lastTop = viewport.scrollTop
    this.remember()
  }

  private scrolled(): void {
    // Showing or resizing the viewport also moves the content; that is not the reader.
    if (this.viewport.clientHeight !== this.height) { this.settle(); return }
    this.readMove()
    this.remember()
  }

  /** Take over how far the reader scrolled since the last look. */
  private readMove(): void {
    const { scrollTop } = this.viewport
    const { distance } = this
    const move = scrollTop - this.lastTop
    // Any move up stops following, even a small one, so that streamed text cannot pull the reader back.
    if (distance <= 1) this.following = true
    else if (move < -1) this.following = false
    else if (move > 0 && distance <= nearEnd) this.following = true
    // Slow scrolling arrives in fractions of a pixel, which have to add up.
    else if (move < 0 && this.following) return
    if (this.anchor) this.anchor.top -= move
    this.lastTop = scrollTop
  }

  /** A press on "latest" starts following at once. A reader who stops on the way there has changed their mind. */
  private arrived(): void {
    const { glideTo } = this
    this.glideTo = undefined
    // Compared with the end at the time, because text can arrive in the last frame.
    if (glideTo === undefined || this.viewport.scrollTop >= glideTo - nearEnd) return
    this.following = false
    this.lastTop = this.viewport.scrollTop
    this.remember()
  }

  private remember(): void {
    const message = this.following ? undefined : this.firstVisible()
    this.anchor = message && { message, top: this.topOf(message) }
    this.paint()
  }

  private topOf(message: Element): number {
    return message.getBoundingClientRect().top - this.viewport.getBoundingClientRect().top
  }

  /** Messages are in visual order, so a long conversation needs only a few measurements. */
  private firstVisible(): HTMLElement | undefined {
    const edge = this.viewport.getBoundingClientRect().top
    let low = 0
    let high = this.messages.length
    while (low < high) {
      const middle = (low + high) >> 1
      if (this.messages[middle]!.getBoundingClientRect().bottom > edge) high = middle
      else low = middle + 1
    }
    return this.messages[low]
  }

  private paint(): void {
    if (this.following) this.unseen.clear()
    const labels = chatMessageListLabels(this.options().labels, this.options().i18n)
    const text = this.unseen.size ? labels.newMessages(this.unseen.size) : labels.latest
    const label = this.latest.querySelector('span')!
    if (label.textContent !== text) label.textContent = text
    if (this.following && document.activeElement === this.latest) this.focusViewport()
    this.latest.hidden = this.following
  }

  private focusViewport(): void { this.viewport.focus({ preventScroll: true }) }

  private click(event: MouseEvent): void {
    const button = event.target instanceof Element ? event.target.closest('button') : null
    if (button === this.latest) {
      // Focus goes where the view goes, so that a screen reader continues from the newest message.
      const newest = this.messages.at(-1)
      if (newest && !newest.hasAttribute('tabindex')) {
        newest.tabIndex = -1
        newest.addEventListener('blur', () => newest.removeAttribute('tabindex'), { once: true })
      }
      (newest ?? this.viewport).focus({ preventScroll: true })
      this.following = true
      this.paint()
      const smooth = !this.options().disableAnimation && !this.motion.getSnapshot()
      if (smooth) this.glideTo = this.viewport.scrollHeight - this.viewport.clientHeight
      this.viewport.scrollTo({ top: this.viewport.scrollHeight, behavior: smooth ? 'smooth' : 'instant' })
    } else if (button?.classList.contains('chat-message-list-older') && !this.options().loadingOlder) {
      this.options().onLoadOlder?.()
    }
  }
}
