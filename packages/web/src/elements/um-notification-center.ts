import { NotificationCenterController } from '@umstack/core'
import type { NotificationCenterOptions, NotificationItem, PopoverPlacement } from '@umstack/core'
import { getElementI18n, observeElementI18n } from './um-locale.js'
import '@umstack/core/css/popover'
import '@umstack/core/css/notification-center'

export type { NotificationCenterOptions, NotificationFilter, NotificationItem } from '@umstack/core'

export class UmNotificationCenter extends HTMLElement {
  static observedAttributes = [
    'open', 'placement', 'trigger-label', 'title', 'all-label',
    'unread-label', 'mark-all-read-label', 'empty-label', 'empty-unread-label',
    'dismissible', 'mark-read-label', 'mark-unread-label', 'dismiss-label', 'marked-all-announcement', 'disable-animation',
  ]

  private root: HTMLDivElement | undefined
  private controller: NotificationCenterController | undefined
  private stopI18n: (() => void) | undefined
  private itemList: readonly NotificationItem[] = []
  private itemClickHandler: NotificationCenterOptions['onItemClick']
  private markReadHandler: NotificationCenterOptions['onMarkRead']
  private markAllHandler: NotificationCenterOptions['onMarkAllRead']
  private dismissHandler: NotificationCenterOptions['onDismiss']
  private unreadFormatter: NotificationCenterOptions['formatUnread']
  private newFormatter: NotificationCenterOptions['formatNew']

  get open() { return this.hasAttribute('open') }
  set open(value: boolean) { this.toggleAttribute('open', value) }
  /** The owner changes `items` after `um-mark-read`, `um-mark-all-read` and `um-dismiss`. */
  get items() { return this.itemList }
  set items(value: readonly NotificationItem[]) { this.itemList = [...value]; this.controller?.sync() }
  get onItemClick() { return this.itemClickHandler }
  set onItemClick(fn: NotificationCenterOptions['onItemClick']) { this.itemClickHandler = fn; this.controller?.sync() }
  get onMarkRead() { return this.markReadHandler }
  set onMarkRead(fn: NotificationCenterOptions['onMarkRead']) { this.markReadHandler = fn; this.controller?.sync() }
  get onMarkAllRead() { return this.markAllHandler }
  set onMarkAllRead(fn: NotificationCenterOptions['onMarkAllRead']) { this.markAllHandler = fn; this.controller?.sync() }
  get onDismiss() { return this.dismissHandler }
  set onDismiss(fn: NotificationCenterOptions['onDismiss']) { this.dismissHandler = fn; this.controller?.sync() }
  get formatUnread() { return this.unreadFormatter }
  set formatUnread(fn: NotificationCenterOptions['formatUnread']) { this.unreadFormatter = fn; this.controller?.sync() }
  get formatNew() { return this.newFormatter }
  set formatNew(fn: NotificationCenterOptions['formatNew']) { this.newFormatter = fn; this.controller?.sync() }

  connectedCallback() {
    if (!this.root) {
      this.root = document.createElement('div')
      this.root.className = 'notification-center'
      this.append(this.root)
      if (this.hasAttribute('default-open')) this.open = true
      this.controller = new NotificationCenterController(this.root, () => this.options())
    }
    this.controller!.connect()
    this.stopI18n?.()
    this.stopI18n = observeElementI18n(this, () => this.controller?.sync())
  }

  disconnectedCallback() {
    this.stopI18n?.()
    this.stopI18n = undefined
    this.controller?.disconnect()
  }
  connectedMoveCallback() {
    // A state-preserving move keeps the open parts and focus.
  }
  attributeChangedCallback() { this.controller?.sync() }

  private options(): NotificationCenterOptions {
    const attr = (name: string) => this.getAttribute(name) ?? undefined
    return {
      i18n: getElementI18n(this),
      items: this.itemList,
      open: this.open,
      placement: attr('placement') as PopoverPlacement | undefined,
      triggerLabel: attr('trigger-label'),
      title: attr('title'),
      allLabel: attr('all-label'),
      unreadLabel: attr('unread-label'),
      markAllReadLabel: attr('mark-all-read-label'),
      emptyLabel: attr('empty-label'),
      emptyUnreadLabel: attr('empty-unread-label'),
      dismissible: this.hasAttribute('dismissible'),
      markReadLabel: attr('mark-read-label'),
      markUnreadLabel: attr('mark-unread-label'),
      dismissLabel: attr('dismiss-label'),
      markedAllAnnouncement: attr('marked-all-announcement'),
      formatUnread: this.unreadFormatter,
      formatNew: this.newFormatter,
      disableAnimation: this.hasAttribute('disable-animation'),
      onOpenChange: open => {
        const accepted = this.dispatchEvent(new CustomEvent('um-open-change', { detail: { open }, bubbles: true, composed: true, cancelable: true }))
        if (accepted) this.open = open
      },
      onItemClick: item => {
        this.dispatchEvent(new CustomEvent('um-item-click', { detail: { item }, bubbles: true, composed: true }))
        this.itemClickHandler?.(item)
      },
      onMarkRead: (id, read) => {
        this.dispatchEvent(new CustomEvent('um-mark-read', { detail: { id, read }, bubbles: true, composed: true }))
        this.markReadHandler?.(id, read)
      },
      onMarkAllRead: () => {
        this.dispatchEvent(new CustomEvent('um-mark-all-read', { bubbles: true, composed: true }))
        this.markAllHandler?.()
      },
      onDismiss: this.dismissHandler || this.hasAttribute('dismissible')
        ? id => {
            this.dispatchEvent(new CustomEvent('um-dismiss', { detail: { id }, bubbles: true, composed: true }))
            this.dismissHandler?.(id)
          }
        : undefined,
    }
  }
}
