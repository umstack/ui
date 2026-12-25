import { xIcon } from './icons.js'
import { observeInteractOutside } from './interact-outside.js'
import { isTopOverlayLayer, pushOverlayLayer, removeOverlayLayer } from './overlay-queue.js'
import type { PopoverPlacement, SemanticColor } from './types.js'

export interface NotificationItem {
  id: string
  title: string
  description?: string
  timestamp?: string
  group?: string
  read?: boolean
  tone?: SemanticColor
  href?: string
  actionLabel?: string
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
  unreadLabel?: string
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
  onMarkRead?: (id: string, read: boolean) => void
  onMarkAllRead?: () => void
  onDismiss?: (id: string) => void
}

function safeHref(href: string | undefined): string | undefined {
  if (!href) return undefined
  const trimmed = href.trim()
  if (/^(https?:|\/|#|\.\.?\/)/i.test(trimmed)) return trimmed
  return undefined
}

function showPanel(el: HTMLElement) {
  const anyEl = el as HTMLElement & { showPopover?: () => void }
  el.hidden = false
  el.dataset.open = 'true'
  if (typeof anyEl.showPopover === 'function') {
    if (!el.hasAttribute('popover')) el.setAttribute('popover', 'manual')
    try { anyEl.showPopover() } catch { /* already open */ }
  }
}

function hidePanel(el: HTMLElement) {
  const anyEl = el as HTMLElement & { hidePopover?: () => void }
  if (typeof anyEl.hidePopover === 'function') {
    try { anyEl.hidePopover() } catch { /* already closed */ }
  }
  el.hidden = true
  delete el.dataset.open
}

let nextNotificationCenterId = 0

/**
 * Framework-free controller for a notification centre popover with unread count badge,
 * All/Unread filter tabs, grouped items, and "Mark all as read" (item 590).
 */
export class NotificationCenterController {
  private readonly id = `um-notification-center-${++nextNotificationCenterId}`
  private readonly anchorName = `--notif-anchor-${nextNotificationCenterId}`
  private internalOpen = false
  private initialized = false
  private wasOpen = false
  private filter: NotificationFilter = 'all'
  private localReadOverrides = new Map<string, boolean>()
  private localDismissed = new Set<string>()
  private previousFocus: HTMLElement | undefined
  private events: AbortController | undefined
  private stopOutside: (() => void) | undefined

  private triggerBtn!: HTMLButtonElement
  private badgeEl!: HTMLSpanElement
  private panel!: HTMLDivElement
  private titleEl!: HTMLHeadingElement
  private markAllBtn!: HTMLButtonElement
  private allTab!: HTMLButtonElement
  private unreadTab!: HTMLButtonElement
  private listEl!: HTMLDivElement
  private statusEl!: HTMLSpanElement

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

    this.triggerBtn.addEventListener('click', () => {
      this.setOpen(!this.isOpen(this.readOptions()))
    }, { signal })

    this.markAllBtn.addEventListener('click', () => {
      const opts = this.readOptions()
      if (!opts.onMarkAllRead) {
        for (const item of opts.items ?? []) this.localReadOverrides.set(item.id, true)
      }
      opts.onMarkAllRead?.()
      this.statusEl.textContent = opts.markedAllAnnouncement || 'All notifications marked as read'
      this.sync()
    }, { signal })

    const switchFilter = (next: NotificationFilter) => {
      if (this.filter === next) return
      this.filter = next
      this.sync()
    }
    this.allTab.addEventListener('click', () => switchFilter('all'), { signal })
    this.unreadTab.addEventListener('click', () => switchFilter('unread'), { signal })

    const onTabKey = (event: KeyboardEvent) => {
      // rtl: two-tab filter list toggles between the only two tabs identically in both directions
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault()
        const next = this.filter === 'all' ? 'unread' : 'all'
        switchFilter(next)
        ;(next === 'all' ? this.allTab : this.unreadTab).focus()
      }
    }
    this.allTab.addEventListener('keydown', onTabKey, { signal })
    this.unreadTab.addEventListener('keydown', onTabKey, { signal })

    this.listEl.addEventListener('click', event => {
      const target = event.target instanceof Element ? event.target : null
      if (!target) return
      const opts = this.readOptions()
      const dismissBtn = target.closest<HTMLButtonElement>('[data-notif-dismiss]')
      if (dismissBtn) {
        const id = dismissBtn.dataset.notifDismiss!
        if (!opts.onDismiss) this.localDismissed.add(id)
        opts.onDismiss?.(id)
        this.sync()
        return
      }
      const toggleReadBtn = target.closest<HTMLButtonElement>('[data-notif-toggle-read]')
      if (toggleReadBtn) {
        const id = toggleReadBtn.dataset.notifToggleRead!
        const item = (opts.items ?? []).find(i => i.id === id)
        if (!item) return
        const nextRead = !this.isRead(item)
        if (!opts.onMarkRead) this.localReadOverrides.set(id, nextRead)
        opts.onMarkRead?.(id, nextRead)
        this.sync()
        return
      }
      const itemEl = target.closest<HTMLElement>('[data-notif-item]')
      if (itemEl) {
        const id = itemEl.dataset.notifItem!
        const item = (opts.items ?? []).find(i => i.id === id)
        if (!item) return
        if (!this.isRead(item)) {
          if (!opts.onMarkRead) this.localReadOverrides.set(id, true)
          opts.onMarkRead?.(id, true)
        }
        opts.onItemClick?.(item)
        this.sync()
      }
    }, { signal })

    this.doc.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || event.defaultPrevented || !this.wasOpen) return
      if (!isTopOverlayLayer(this.doc, this.id)) return
      event.preventDefault()
      event.stopPropagation()
      this.setOpen(false)
    }, { signal })

    this.sync()
  }

  disconnect() {
    this.stopOutside?.()
    this.stopOutside = undefined
    this.events?.abort()
    this.events = undefined
    removeOverlayLayer(this.doc, this.id)
    if (this.wasOpen) {
      this.wasOpen = false
      if (this.panel) hidePanel(this.panel)
      this.restoreFocus()
    }
  }

  sync() {
    if (!this.panel) return
    const opts = this.readOptions()
    if (!this.initialized) {
      this.internalOpen = Boolean(opts.defaultOpen)
      this.initialized = true
    }

    const visibleItems = (opts.items ?? []).filter(item => !this.localDismissed.has(item.id))
    const unreadCount = visibleItems.filter(item => !this.isRead(item)).length
    const open = this.isOpen(opts)

    const baseTriggerLabel = opts.triggerLabel || 'Notifications'
    this.triggerBtn.setAttribute('aria-label', unreadCount > 0 ? `${baseTriggerLabel} (${unreadCount} unread)` : baseTriggerLabel)
    this.triggerBtn.setAttribute('aria-expanded', String(open))
    this.badgeEl.hidden = unreadCount === 0
    this.badgeEl.textContent = unreadCount > 99 ? '99+' : String(unreadCount)

    this.panel.dataset.placement = opts.placement ?? 'bottom'
    if (opts.disableAnimation) this.panel.setAttribute('data-disable-animation', '')
    else this.panel.removeAttribute('data-disable-animation')

    this.titleEl.textContent = opts.title || 'Notifications'
    this.markAllBtn.textContent = opts.markAllReadLabel || 'Mark all as read'
    this.markAllBtn.disabled = unreadCount === 0

    this.allTab.textContent = opts.allLabel || 'All'
    this.allTab.setAttribute('aria-selected', String(this.filter === 'all'))
    this.allTab.tabIndex = this.filter === 'all' ? 0 : -1

    const unreadLabel = opts.unreadLabel || 'Unread'
    this.unreadTab.textContent = unreadCount > 0 ? `${unreadLabel} (${unreadCount})` : unreadLabel
    this.unreadTab.setAttribute('aria-selected', String(this.filter === 'unread'))
    this.unreadTab.tabIndex = this.filter === 'unread' ? 0 : -1

    this.renderItems(visibleItems, opts)

    if (open && !this.wasOpen) {
      this.openPanel()
    } else if (!open && this.wasOpen) {
      this.closePanel()
    }
  }

  private isOpen(opts: NotificationCenterOptions): boolean {
    return opts.open !== undefined ? Boolean(opts.open) : this.internalOpen
  }

  private isRead(item: NotificationItem): boolean {
    if (this.localReadOverrides.has(item.id)) return this.localReadOverrides.get(item.id)!
    return Boolean(item.read)
  }

  private setOpen(next: boolean) {
    const opts = this.readOptions()
    if (opts.open === undefined) this.internalOpen = next
    opts.onOpenChange?.(next)
    this.sync()
  }

  private openPanel() {
    const doc = this.doc
    this.previousFocus = doc.activeElement instanceof HTMLElement ? doc.activeElement : this.triggerBtn
    this.wasOpen = true
    showPanel(this.panel)
    pushOverlayLayer(doc, { id: this.id, element: this.panel, close: () => this.setOpen(false) })
    this.stopOutside?.()
    this.stopOutside = observeInteractOutside(
      () => [this.panel, this.triggerBtn],
      () => this.setOpen(false),
    )
    this.allTab.focus({ preventScroll: true })
  }

  private closePanel() {
    this.wasOpen = false
    this.stopOutside?.()
    this.stopOutside = undefined
    removeOverlayLayer(this.doc, this.id)
    hidePanel(this.panel)
    this.restoreFocus()
  }

  private restoreFocus() {
    const target = this.previousFocus ?? this.triggerBtn
    this.previousFocus = undefined
    if (target?.isConnected && (this.doc.activeElement === this.doc.body || this.panel?.contains(this.doc.activeElement))) {
      target.focus({ preventScroll: true })
    }
  }

  private renderItems(items: readonly NotificationItem[], opts: NotificationCenterOptions) {
    const doc = this.doc
    const filtered = this.filter === 'unread' ? items.filter(item => !this.isRead(item)) : items

    if (filtered.length === 0) {
      const empty = doc.createElement('p')
      empty.className = 'notification-center-empty'
      empty.textContent = this.filter === 'unread'
        ? (opts.emptyUnreadLabel || 'No unread notifications')
        : (opts.emptyLabel || 'No notifications')
      this.listEl.replaceChildren(empty)
      return
    }

    const groups = new Map<string, NotificationItem[]>()
    for (const item of filtered) {
      const groupName = item.group ?? ''
      const existing = groups.get(groupName)
      if (existing) existing.push(item)
      else groups.set(groupName, [item])
    }

    const sections: HTMLElement[] = []
    for (const [groupName, groupItems] of groups) {
      const section = doc.createElement('section')
      section.className = 'notification-center-group'
      if (groupName) {
        section.setAttribute('aria-label', groupName)
        const heading = doc.createElement('h3')
        heading.className = 'notification-center-group-title'
        heading.textContent = groupName
        section.append(heading)
      }

      const ul = doc.createElement('ul')
      ul.className = 'notification-center-items'

      for (const item of groupItems) {
        const read = this.isRead(item)
        const li = doc.createElement('li')
        li.className = 'notification-center-item'
        li.dataset.notifItem = item.id
        li.dataset.read = String(read)
        if (item.tone) li.dataset.tone = item.tone

        const dot = doc.createElement('span')
        dot.className = 'notification-center-dot'
        dot.setAttribute('aria-hidden', 'true')
        dot.hidden = read

        const body = doc.createElement('div')
        body.className = 'notification-center-item-body'

        const href = safeHref(item.href)
        const titleNode = href ? doc.createElement('a') : doc.createElement('button')
        titleNode.className = 'notification-center-item-title'
        if (href && titleNode instanceof HTMLAnchorElement) {
          titleNode.href = href
        } else if (titleNode instanceof HTMLButtonElement) {
          titleNode.type = 'button'
        }
        titleNode.textContent = item.title
        body.append(titleNode)

        if (item.description) {
          const desc = doc.createElement('p')
          desc.className = 'notification-center-item-desc'
          desc.textContent = item.description
          body.append(desc)
        }
        if (item.timestamp) {
          const time = doc.createElement('span')
          time.className = 'notification-center-item-time'
          time.textContent = item.timestamp
          body.append(time)
        }

        const itemActions = doc.createElement('div')
        itemActions.className = 'notification-center-item-actions'

        const toggleRead = doc.createElement('button')
        toggleRead.type = 'button'
        toggleRead.className = 'notification-center-read-toggle'
        toggleRead.dataset.notifToggleRead = item.id
        toggleRead.setAttribute('aria-label', read ? (opts.markUnreadLabel || 'Mark as unread') : (opts.markReadLabel || 'Mark as read'))
        toggleRead.textContent = read ? '○' : '●'
        itemActions.append(toggleRead)

        if (opts.dismissible || opts.onDismiss) {
          const dismiss = doc.createElement('button')
          dismiss.type = 'button'
          dismiss.className = 'notification-center-dismiss'
          dismiss.dataset.notifDismiss = item.id
          dismiss.setAttribute('aria-label', opts.dismissLabel || 'Dismiss')
          const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg')
          svg.setAttribute('aria-hidden', 'true')
          svg.setAttribute('viewBox', '0 0 24 24')
          svg.setAttribute('fill', 'none')
          svg.setAttribute('stroke', 'currentColor')
          svg.setAttribute('stroke-width', '2')
          const path = doc.createElementNS('http://www.w3.org/2000/svg', 'path')
          path.setAttribute('d', xIcon)
          svg.append(path)
          dismiss.append(svg)
          itemActions.append(dismiss)
        }

        li.append(dot, body, itemActions)
        ul.append(li)
      }

      section.append(ul)
      sections.push(section)
    }

    this.listEl.replaceChildren(...sections)
  }

  private build() {
    const doc = this.doc

    this.triggerBtn = doc.createElement('button')
    this.triggerBtn.type = 'button'
    this.triggerBtn.className = 'notification-center-trigger'
    this.triggerBtn.style.setProperty('anchor-name', this.anchorName)
    this.triggerBtn.setAttribute('aria-haspopup', 'dialog')
    this.triggerBtn.setAttribute('aria-controls', this.id)

    const bell = doc.createElementNS('http://www.w3.org/2000/svg', 'svg')
    bell.setAttribute('aria-hidden', 'true')
    bell.setAttribute('viewBox', '0 0 24 24')
    bell.setAttribute('fill', 'none')
    bell.setAttribute('stroke', 'currentColor')
    bell.setAttribute('stroke-width', '2')
    bell.setAttribute('stroke-linecap', 'round')
    bell.setAttribute('stroke-linejoin', 'round')
    const p1 = doc.createElementNS('http://www.w3.org/2000/svg', 'path')
    p1.setAttribute('d', 'M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9')
    const p2 = doc.createElementNS('http://www.w3.org/2000/svg', 'path')
    p2.setAttribute('d', 'M13.73 21a2 2 0 0 1-3.46 0')
    bell.append(p1, p2)

    this.badgeEl = doc.createElement('span')
    this.badgeEl.className = 'notification-center-badge'
    this.badgeEl.setAttribute('aria-hidden', 'true')
    this.badgeEl.hidden = true

    this.triggerBtn.append(bell, this.badgeEl)

    this.panel = doc.createElement('div')
    this.panel.id = this.id
    this.panel.className = 'popover notification-center-panel'
    if (typeof (this.panel as HTMLElement & { showPopover?: () => void }).showPopover === 'function') {
      this.panel.setAttribute('popover', 'manual')
    }
    this.panel.style.setProperty('position-anchor', this.anchorName)
    this.panel.setAttribute('role', 'dialog')
    this.panel.setAttribute('aria-labelledby', `${this.id}-title`)
    this.panel.hidden = true

    const header = doc.createElement('header')
    header.className = 'notification-center-header'
    this.titleEl = doc.createElement('h2')
    this.titleEl.id = `${this.id}-title`
    this.titleEl.className = 'notification-center-title'

    this.markAllBtn = doc.createElement('button')
    this.markAllBtn.type = 'button'
    this.markAllBtn.className = 'notification-center-mark-all'
    header.append(this.titleEl, this.markAllBtn)

    const tabs = doc.createElement('div')
    tabs.className = 'notification-center-tabs'
    tabs.setAttribute('role', 'tablist')

    this.allTab = doc.createElement('button')
    this.allTab.type = 'button'
    this.allTab.className = 'notification-center-tab'
    this.allTab.setAttribute('role', 'tab')

    this.unreadTab = doc.createElement('button')
    this.unreadTab.type = 'button'
    this.unreadTab.className = 'notification-center-tab'
    this.unreadTab.setAttribute('role', 'tab')

    tabs.append(this.allTab, this.unreadTab)

    this.listEl = doc.createElement('div')
    this.listEl.className = 'notification-center-list'
    this.listEl.setAttribute('role', 'tabpanel')

    this.statusEl = doc.createElement('span')
    this.statusEl.className = 'notification-center-status'
    this.statusEl.setAttribute('role', 'status')

    this.panel.append(header, tabs, this.listEl, this.statusEl)
    this.root.replaceChildren(this.triggerBtn, this.panel)
  }
}
