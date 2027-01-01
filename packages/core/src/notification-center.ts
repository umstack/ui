import { Announcer } from './announcer.js'
import { inlineArrowStep } from './direction.js'
import type { I18nContextValue } from './i18n/context.js'
import { englishI18n } from './i18n/labels.js'
import { xIcon } from './icons.js'
import { observeInteractOutside } from './interact-outside.js'
import { createButton, createStrokeIcon, hidePanel, KeyedContent, returnFocus, safeHref, setText, setUnavailable, showPanel } from './overlay-parts.js'
import { pushOverlayLayer } from './overlay-stack.js'
import type { PopoverPlacement, SemanticColor } from './types.js'

export interface NotificationItem {
  id: string
  title: string
  description?: string
  /** Visible time, already formatted, such as "5 minutes ago". */
  timestamp?: string
  /** Exact time for `<time datetime>`, in ISO format. */
  dateTime?: string
  group?: string
  read?: boolean
  tone?: SemanticColor
  href?: string
}

export type NotificationFilter = 'all' | 'unread'

export interface NotificationCenterOptions {
  items: readonly NotificationItem[]
  open?: boolean
  defaultOpen?: boolean
  placement?: PopoverPlacement
  triggerLabel?: string
  title?: string
  allLabel?: string
  /** Name of the filter, and the spoken mark of an unread message. */
  unreadLabel?: string
  /** Number of unread messages in the name of the button. Defaults to "3 unread". */
  formatUnread?: (count: number) => string
  /** Spoken when messages arrive. Messages that come close together are announced once. */
  formatNew?: (count: number) => string
  markAllReadLabel?: string
  markReadLabel?: string
  markUnreadLabel?: string
  dismissLabel?: string
  emptyLabel?: string
  emptyUnreadLabel?: string
  markedAllAnnouncement?: string
  dismissible?: boolean
  disableAnimation?: boolean
  onOpenChange?: (open: boolean) => void
  onItemClick?: (item: NotificationItem) => void
  /** With this callback, or the two below, the owner changes `items`. Without it the component remembers the change. */
  onMarkRead?: (id: string, read: boolean) => void
  onMarkAllRead?: () => void
  onDismiss?: (id: string) => void
  /** Texts of the page's locale provider. The text options win over it. */
  i18n?: I18nContextValue
}

const BELL = ['M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9', 'M13.73 21a2 2 0 0 1-3.46 0']
const NEW_MESSAGES_DELAY = 2000

let nextNotificationCenterId = 0

/** A button with the number of unread messages, and a panel with the messages in groups. */
export class NotificationCenterController {
  private readonly id = `um-notification-center-${++nextNotificationCenterId}`
  private readonly anchorName = `--notif-anchor-${nextNotificationCenterId}`
  private internalOpen = false
  private initialized = false
  private shown = false
  private filter: NotificationFilter = 'all'
  /** Changes made here for an owner without callbacks, until the message itself changes. */
  private readOverrides = new Map<string, { base: boolean; read: boolean }>()
  private dismissed = new Set<string>()
  private knownIds: Set<string> | undefined
  private newMessages = 0
  private newTimer: ReturnType<typeof setTimeout> | undefined
  private markedAll = false
  private previousFocus: HTMLElement | undefined
  private events: AbortController | undefined
  private announcer: Announcer | undefined
  private release: (() => void) | undefined

  private triggerBtn!: HTMLButtonElement
  private badgeEl!: HTMLSpanElement
  private panel!: HTMLDivElement
  private titleEl!: HTMLHeadingElement
  private markAllBtn!: HTMLButtonElement
  private tabs!: Record<NotificationFilter, HTMLButtonElement>
  private tabList!: HTMLDivElement
  private listEl!: HTMLDivElement
  private list!: KeyedContent

  constructor(
    readonly root: HTMLElement,
    private readOptions: () => NotificationCenterOptions,
  ) {}

  private get doc(): Document { return this.root.ownerDocument }

  connect() {
    this.disconnect()
    this.events = new AbortController()
    const { signal } = this.events
    this.build()
    this.announcer = new Announcer()
    this.triggerBtn.addEventListener('click', () => this.setOpen(!this.isOpen(this.readOptions())), { signal })
    this.markAllBtn.addEventListener('click', () => this.markAll(), { signal })
    this.tabs.all.addEventListener('click', () => this.setFilter('all'), { signal })
    this.tabs.unread.addEventListener('click', () => this.setFilter('unread'), { signal })
    this.tabList.addEventListener('keydown', event => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      const next = event.key === 'Home' ? 'all' : event.key === 'End' ? 'unread'
        : inlineArrowStep(event.key, this.tabList) ? (this.filter === 'all' ? 'unread' : 'all') : undefined
      if (!next) return
      event.preventDefault()
      this.setFilter(next)
      this.tabs[next].focus()
    }, { signal })
    this.listEl.addEventListener('click', event => this.onListClick(event), { signal })
    this.sync()
  }

  disconnect() {
    this.events?.abort()
    this.events = undefined
    this.closePanel()
    this.announcer?.dispose()
    this.announcer = undefined
    clearTimeout(this.newTimer)
    this.newTimer = undefined
    this.newMessages = 0
    this.knownIds = undefined
    this.markedAll = false
  }

  sync() {
    if (!this.events) return
    const options = this.readOptions()
    const { t } = options.i18n ?? englishI18n
    if (!this.initialized) {
      this.internalOpen = Boolean(options.defaultOpen)
      this.initialized = true
    }
    const all = options.items ?? []
    for (const item of all) if (this.readOverrides.get(item.id)?.base !== Boolean(item.read)) this.readOverrides.delete(item.id)
    const items = all.filter(item => !this.dismissed.has(item.id))
    const unread = items.filter(item => !this.isRead(item)).length
    const open = this.isOpen(options)
    this.noticeNew(all)

    const triggerLabel = options.triggerLabel || t('notificationCenter.title', 'Notifications')
    const count = options.formatUnread?.(unread) ?? t('notificationCenter.unreadCount', '{count} unread', { count: unread })
    this.triggerBtn.setAttribute('aria-label', unread > 0 ? `${triggerLabel}, ${count}` : triggerLabel)
    this.triggerBtn.setAttribute('aria-expanded', String(open))
    this.badgeEl.hidden = unread === 0
    setText(this.badgeEl, unread > 99 ? '99+' : String(unread))

    this.panel.dataset.placement = options.placement ?? 'bottom'
    this.panel.toggleAttribute('data-disable-animation', Boolean(options.disableAnimation))
    const title = options.title || t('notificationCenter.title', 'Notifications')
    setText(this.titleEl, title)
    setText(this.markAllBtn, options.markAllReadLabel || t('notificationCenter.markAllRead', 'Mark all as read'))
    setUnavailable(this.markAllBtn, unread === 0)

    const unreadLabel = options.unreadLabel || t('notificationCenter.unread', 'Unread')
    this.tabList.setAttribute('aria-label', title)
    setText(this.tabs.all, options.allLabel || t('notificationCenter.all', 'All'))
    setText(this.tabs.unread, unread > 0 ? `${unreadLabel} (${unread})` : unreadLabel)
    for (const [filter, tab] of Object.entries(this.tabs)) {
      tab.setAttribute('aria-selected', String(filter === this.filter))
      tab.tabIndex = filter === this.filter ? 0 : -1
    }
    this.listEl.setAttribute('aria-labelledby', this.tabs[this.filter].id)
    this.renderList(this.filter === 'unread' ? items.filter(item => !this.isRead(item)) : items, options)

    if (this.markedAll && unread === 0) {
      this.markedAll = false
      this.announcer?.announce(options.markedAllAnnouncement || t('notificationCenter.markedAll', 'All notifications marked as read'))
    }
    if (open) this.openPanel()
    else this.closePanel()
  }

  private isOpen(options: NotificationCenterOptions) { return options.open ?? this.internalOpen }
  private isRead(item: NotificationItem) { return this.readOverrides.get(item.id)?.read ?? Boolean(item.read) }

  private setOpen(open: boolean) {
    const options = this.readOptions()
    if (options.open === undefined) this.internalOpen = open
    options.onOpenChange?.(open)
    this.sync()
  }

  private setFilter(filter: NotificationFilter) {
    if (filter === this.filter) return
    this.filter = filter
    this.sync()
  }

  private setRead(item: NotificationItem, read: boolean) {
    const { onMarkRead } = this.readOptions()
    if (onMarkRead) onMarkRead(item.id, read)
    else this.readOverrides.set(item.id, { base: Boolean(item.read), read })
  }

  private markAll() {
    const { items, onMarkAllRead } = this.readOptions()
    if (items.every(item => this.dismissed.has(item.id) || this.isRead(item))) return
    this.markedAll = true
    if (onMarkAllRead) onMarkAllRead()
    else for (const item of items) this.readOverrides.set(item.id, { base: Boolean(item.read), read: true })
    this.sync()
  }

  private onListClick(event: MouseEvent) {
    const target = event.target instanceof Element ? event.target : null
    const options = this.readOptions()
    const id = target?.closest<HTMLElement>('[data-notif-item]')?.dataset.notifItem
    const item = options.items.find(candidate => candidate.id === id)
    if (!target || !item) return
    if (target.closest('[data-notif-dismiss]')) {
      if (options.onDismiss) options.onDismiss(item.id)
      else this.dismissed.add(item.id)
    } else if (target.closest('[data-notif-toggle-read]')) {
      this.setRead(item, !this.isRead(item))
    } else {
      if (!this.isRead(item)) this.setRead(item, true)
      options.onItemClick?.(item)
    }
    this.sync()
  }

  /** One announcement for messages that come close together. The first list is not news. */
  private noticeNew(items: readonly NotificationItem[]) {
    const known = this.knownIds
    this.knownIds = new Set(items.map(item => item.id))
    if (!known) return
    this.newMessages += items.filter(item => !known.has(item.id) && !item.read).length
    if (this.newMessages === 0 || this.newTimer !== undefined) return
    this.newTimer = setTimeout(() => {
      this.newTimer = undefined
      const count = this.newMessages
      this.newMessages = 0
      const { formatNew, i18n } = this.readOptions()
      const { t } = i18n ?? englishI18n
      this.announcer?.announce(formatNew?.(count)
        ?? t('notificationCenter.newCount', { one: '{count} new notification', other: '{count} new notifications' }, { count }))
    }, NEW_MESSAGES_DELAY)
  }

  private openPanel() {
    if (this.shown) return
    this.shown = true
    const { panel, doc } = this
    this.previousFocus = doc.activeElement instanceof HTMLElement ? doc.activeElement : undefined
    showPanel(panel)
    const popLayer = pushOverlayLayer({ element: panel, close: () => this.setOpen(false) })
    const stopOutside = observeInteractOutside(() => [panel, this.triggerBtn], () => this.setOpen(false))
    this.release = () => { popLayer(); stopOutside() }
    this.tabs[this.filter].focus({ preventScroll: true })
  }

  private closePanel() {
    if (!this.shown) return
    this.shown = false
    this.release?.()
    this.release = undefined
    returnFocus(this.panel, this.previousFocus, this.triggerBtn)
    this.previousFocus = undefined
    hidePanel(this.panel)
  }

  private renderList(items: readonly NotificationItem[], options: NotificationCenterOptions) {
    const { doc, listEl } = this
    const { t } = options.i18n ?? englishI18n
    const labels = {
      read: options.markReadLabel || t('notificationCenter.markRead', 'Mark as read'),
      unread: options.markUnreadLabel || t('notificationCenter.markUnread', 'Mark as unread'),
      dismiss: options.dismissible || options.onDismiss ? options.dismissLabel || t('notificationCenter.dismiss', 'Dismiss') : undefined,
      status: options.unreadLabel || t('notificationCenter.unread', 'Unread'),
    }
    const empty = items.length > 0 ? undefined
      : this.filter === 'unread' ? options.emptyUnreadLabel || t('notificationCenter.emptyUnread', 'No unread notifications') : options.emptyLabel || t('notificationCenter.empty', 'No notifications')

    // Where focus goes when its message leaves the list.
    const focused = doc.activeElement?.closest<HTMLElement>('[data-notif-item]')
    const index = focused ? [...listEl.querySelectorAll('[data-notif-item]')].indexOf(focused) : -1
    const control = doc.activeElement?.className.split(' ')[0]

    const lostFocus = this.list.render([items.map(item => [item, this.isRead(item)]), labels, empty], () => {
      if (empty !== undefined) {
        const message = doc.createElement('p')
        message.className = 'notification-center-empty'
        message.textContent = empty
        return [message]
      }
      const groups = new Map<string, NotificationItem[]>()
      for (const item of items) {
        const group = groups.get(item.group ?? '')
        if (group) group.push(item)
        else groups.set(item.group ?? '', [item])
      }
      return [...groups].map(([name, members]) => {
        const section = doc.createElement('section')
        section.className = 'notification-center-group'
        if (name) {
          const heading = doc.createElement('h3')
          heading.className = 'notification-center-group-title'
          heading.textContent = name
          section.append(heading)
        }
        const list = doc.createElement('ul')
        list.className = 'notification-center-items'
        list.append(...members.map(item => this.createItem(item, labels)))
        section.append(list)
        return section
      })
    })
    if (!lostFocus) return
    const next = [...listEl.querySelectorAll<HTMLElement>('[data-notif-item]')]
    const neighbour = next[Math.min(Math.max(index, 0), next.length - 1)]
    const target = control ? neighbour?.querySelector<HTMLElement>(`.${control}`) : undefined
    ;(target ?? this.tabs[this.filter]).focus({ preventScroll: true })
  }

  private createItem(item: NotificationItem, labels: { read: string; unread: string; dismiss: string | undefined; status: string }) {
    const { doc } = this
    const read = this.isRead(item)
    const row = doc.createElement('li')
    row.className = 'notification-center-item'
    row.dataset.notifItem = item.id
    row.dataset.read = String(read)
    if (item.tone) row.dataset.tone = item.tone

    const dot = doc.createElement('span')
    dot.className = 'notification-center-dot'
    dot.setAttribute('aria-hidden', 'true')
    dot.hidden = read

    const body = doc.createElement('div')
    body.className = 'notification-center-item-body'
    const href = safeHref(item.href)
    const title = href ? doc.createElement('a') : createButton(doc, '')
    title.className = 'notification-center-item-title'
    title.dataset.focusKey = `title-${item.id}`
    if (href) title.setAttribute('href', href)
    title.textContent = item.title
    if (!read) {
      const status = doc.createElement('span')
      status.className = 'notification-center-hidden-text'
      status.textContent = labels.status
      body.append(status)
    }
    body.append(title)
    if (item.description) {
      const description = doc.createElement('p')
      description.className = 'notification-center-item-desc'
      description.textContent = item.description
      body.append(description)
    }
    if (item.timestamp) {
      const time = doc.createElement('time')
      time.className = 'notification-center-item-time'
      if (item.dateTime) time.dateTime = item.dateTime
      time.textContent = item.timestamp
      body.append(time)
    }

    const actions = doc.createElement('div')
    actions.className = 'notification-center-item-actions'
    const toggle = createButton(doc, 'notification-center-read-toggle')
    toggle.dataset.notifToggleRead = item.id
    toggle.dataset.focusKey = `read-${item.id}`
    toggle.setAttribute('aria-label', `${read ? labels.unread : labels.read}: ${item.title}`)
    toggle.textContent = read ? '○' : '●'
    actions.append(toggle)
    if (labels.dismiss) {
      const dismiss = createButton(doc, 'notification-center-dismiss')
      dismiss.dataset.notifDismiss = item.id
      dismiss.dataset.focusKey = `dismiss-${item.id}`
      dismiss.setAttribute('aria-label', `${labels.dismiss}: ${item.title}`)
      dismiss.append(createStrokeIcon(doc, xIcon))
      actions.append(dismiss)
    }
    row.append(dot, body, actions)
    return row
  }

  private build() {
    const { doc } = this
    this.triggerBtn = createButton(doc, 'notification-center-trigger')
    this.triggerBtn.style.setProperty('anchor-name', this.anchorName)
    this.triggerBtn.setAttribute('aria-haspopup', 'dialog')
    this.triggerBtn.setAttribute('aria-controls', this.id)
    this.badgeEl = doc.createElement('span')
    this.badgeEl.className = 'notification-center-badge'
    this.badgeEl.setAttribute('aria-hidden', 'true')
    this.triggerBtn.append(createStrokeIcon(doc, ...BELL), this.badgeEl)

    const panel = this.panel = doc.createElement('div')
    panel.id = this.id
    panel.className = 'popover notification-center-panel'
    panel.style.setProperty('position-anchor', this.anchorName)
    panel.setAttribute('role', 'dialog')
    panel.setAttribute('aria-labelledby', `${this.id}-title`)
    panel.hidden = true

    const header = doc.createElement('header')
    header.className = 'notification-center-header'
    this.titleEl = doc.createElement('h2')
    this.titleEl.id = `${this.id}-title`
    this.titleEl.className = 'notification-center-title'
    this.markAllBtn = createButton(doc, 'notification-center-mark-all')
    header.append(this.titleEl, this.markAllBtn)

    this.listEl = doc.createElement('div')
    this.listEl.id = `${this.id}-list`
    this.listEl.className = 'notification-center-list'
    this.listEl.setAttribute('role', 'tabpanel')
    this.list = new KeyedContent(this.listEl)

    const createTab = (filter: NotificationFilter) => {
      const tab = createButton(doc, 'notification-center-tab')
      tab.id = `${this.id}-${filter}`
      tab.setAttribute('role', 'tab')
      tab.setAttribute('aria-controls', this.listEl.id)
      return tab
    }
    this.tabs = { all: createTab('all'), unread: createTab('unread') }
    this.tabList = doc.createElement('div')
    this.tabList.className = 'notification-center-tabs'
    this.tabList.setAttribute('role', 'tablist')
    this.tabList.append(this.tabs.all, this.tabs.unread)

    panel.append(header, this.tabList, this.listEl)
    this.root.replaceChildren(this.triggerBtn, panel)
  }
}
