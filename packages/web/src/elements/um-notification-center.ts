import { NotificationCenterController } from '@umstack/core'
import type { NotificationCenterOptions, NotificationItem, PopoverPlacement } from '@umstack/core'
import '@umstack/core/css/popover'
import '@umstack/core/css/notification-center'

export type { NotificationCenterOptions, NotificationFilter, NotificationItem } from '@umstack/core'

export class UmNotificationCenter extends HTMLElement {
  static observedAttributes = [
    'open', 'default-open', 'placement', 'trigger-label', 'title', 'all-label',
    'unread-label', 'mark-all-read-label', 'empty-label', 'empty-unread-label',
    'dismissible', 'disable-animation',
  ]

  private root: HTMLDivElement | undefined
  private controller: NotificationCenterController | undefined
  private itemList: readonly NotificationItem[] = []
  private itemClickHandler: NotificationCenterOptions['onItemClick']
  private markReadHandler: NotificationCenterOptions['onMarkRead']
  private markAllHandler: NotificationCenterOptions['onMarkAllRead']
  private dismissHandler: NotificationCenterOptions['onDismiss']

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

  connectedCallback() {
    if (!this.root) {
      this.root = document.createElement('div')
      this.root.className = 'notification-center'
      this.append(this.root)
      this.controller = new NotificationCenterController(this.root, () => this.options())
    }
    this.controller!.connect()
  }

  disconnectedCallback() { this.controller?.disconnect() }
  attributeChangedCallback() { this.controller?.sync() }

  private options(): NotificationCenterOptions {
    const attr = (name: string) => this.getAttribute(name) ?? undefined
    return {
      items: this.itemList,
      open: this.hasAttribute('open') ? this.getAttribute('open') !== 'false' : undefined,
      defaultOpen: this.hasAttribute('default-open'),
      placement: attr('placement') as PopoverPlacement | undefined,
      triggerLabel: attr('trigger-label'),
      title: attr('title'),
      allLabel: attr('all-label'),
      unreadLabel: attr('unread-label'),
      markAllReadLabel: attr('mark-all-read-label'),
      emptyLabel: attr('empty-label'),
      emptyUnreadLabel: attr('empty-unread-label'),
      dismissible: this.hasAttribute('dismissible'),
      disableAnimation: this.hasAttribute('disable-animation'),
      onOpenChange: open => {
        this.dispatchEvent(new CustomEvent('um-open-change', { detail: { open }, bubbles: true, composed: true }))
      },
      onItemClick: item => {
        this.dispatchEvent(new CustomEvent('um-item-click', { detail: { item }, bubbles: true, composed: true }))
        this.itemClickHandler?.(item)
      },
      onMarkRead: this.markReadHandler
        ? (id, read) => {
            this.dispatchEvent(new CustomEvent('um-mark-read', { detail: { id, read }, bubbles: true, composed: true }))
            this.markReadHandler?.(id, read)
          }
        : undefined,
      onMarkAllRead: this.markAllHandler
        ? () => {
            this.dispatchEvent(new CustomEvent('um-mark-all-read', { bubbles: true, composed: true }))
            this.markAllHandler?.()
          }
        : undefined,
      onDismiss: this.dismissHandler
        ? id => {
            this.dispatchEvent(new CustomEvent('um-dismiss', { detail: { id }, bubbles: true, composed: true }))
            this.dismissHandler?.(id)
          }
        : undefined,
    }
  }
}
