import '@umstack/core/css/popover'
import '@umstack/core/css/notification-center'
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  untracked,
  viewChild,
} from '@angular/core'
import { cls, NotificationCenterController } from '@umstack/core'
import type { NotificationCenterOptions, NotificationFilter, NotificationItem, PopoverPlacement } from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { NotificationCenterOptions, NotificationFilter, NotificationItem }

@Component({
  selector: 'um-notification-center',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<div #rootEl [class]="cls('notification-center', class())"></div>`,
})
export class UmNotificationCenter {
  readonly items = input<readonly NotificationItem[]>([])
  readonly open = input<boolean | undefined>(undefined)
  readonly defaultOpen = input<boolean | undefined>(undefined)
  readonly placement = input<PopoverPlacement | undefined>(undefined)
  readonly triggerLabel = input<string | undefined>(undefined)
  readonly title = input<string | undefined>(undefined)
  readonly allLabel = input<string | undefined>(undefined)
  readonly unreadLabel = input<string | undefined>(undefined)
  readonly markAllReadLabel = input<string | undefined>(undefined)
  readonly emptyLabel = input<string | undefined>(undefined)
  readonly emptyUnreadLabel = input<string | undefined>(undefined)
  readonly dismissible = input<boolean | undefined>(undefined)
  readonly formatUnread = input<NotificationCenterOptions['formatUnread']>(undefined)
  readonly formatNew = input<NotificationCenterOptions['formatNew']>(undefined)
  readonly markReadLabel = input<string | undefined>(undefined)
  readonly markUnreadLabel = input<string | undefined>(undefined)
  readonly dismissLabel = input<string | undefined>(undefined)
  readonly markedAllAnnouncement = input<string | undefined>(undefined)
  readonly disableAnimation = input<boolean | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly openChange = output<boolean>()
  readonly itemClick = output<NotificationItem>()
  /** The owner changes `items` after this and the two events below. */
  readonly markRead = output<{ id: string; read: boolean }>()
  readonly markAllRead = output<void>()
  readonly dismiss = output<string>()

  protected readonly cls = cls
  private readonly i18n = injectI18n()
  private readonly rootEl = viewChild.required<ElementRef<HTMLDivElement>>('rootEl')
  private readonly options = computed<NotificationCenterOptions>(() => ({
    items: this.items(),
    open: this.open(),
    defaultOpen: this.defaultOpen(),
    placement: this.placement(),
    triggerLabel: this.triggerLabel(),
    title: this.title(),
    allLabel: this.allLabel(),
    unreadLabel: this.unreadLabel(),
    markAllReadLabel: this.markAllReadLabel(),
    emptyLabel: this.emptyLabel(),
    emptyUnreadLabel: this.emptyUnreadLabel(),
    dismissible: this.dismissible(),
    formatUnread: this.formatUnread(),
    formatNew: this.formatNew(),
    markReadLabel: this.markReadLabel(),
    markUnreadLabel: this.markUnreadLabel(),
    dismissLabel: this.dismissLabel(),
    markedAllAnnouncement: this.markedAllAnnouncement(),
    disableAnimation: this.disableAnimation(),
    onOpenChange: open => this.openChange.emit(open),
    onItemClick: item => this.itemClick.emit(item),
    onMarkRead: (id, read) => this.markRead.emit({ id, read }),
    onMarkAllRead: () => this.markAllRead.emit(),
    onDismiss: this.dismissible() ? id => this.dismiss.emit(id) : undefined,
    i18n: this.i18n(),
  }))
  private controller: NotificationCenterController | undefined

  constructor() {
    afterRenderEffect(() => {
      this.options()
      const root = this.rootEl().nativeElement
      untracked(() => {
        if (this.controller) { this.controller.sync(); return }
        this.controller = new NotificationCenterController(root, () => untracked(this.options))
        this.controller.connect()
      })
    })
    inject(DestroyRef).onDestroy(() => this.controller?.disconnect())
  }
}
