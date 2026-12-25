import '@umstack/core/css/tab-bar'
import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core'
import {
  buildTabBarView,
  cls,
  computeTabBarOverflow,
  nextTabAfterClose,
  reorderTabBarItems,
  resolveTabBarValue,
  TabBarController,
  type TabBarItem,
  type TabBarLabels,
  type TabBarOptions,
  type TabBarOverflowMode,
  type TabBarOverflowSplit,
  type TabBarReorderEvent,
} from '@umstack/core'

export { nextTabAfterClose, reorderTabBarItems }
export type { TabBarItem, TabBarLabels, TabBarOptions, TabBarOverflowMode, TabBarReorderEvent }

export interface TabBarSelectEvent {
  value: string
  item: TabBarItem
  event?: Event
}

export interface TabBarCloseEvent {
  value: string
  item: TabBarItem
}

@Component({
  selector: 'um-tab-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (view().isLinkNav) {
      <nav #rootEl [class]="cls('tab-bar', class())" [attr.aria-label]="label()" [attr.data-overflow]="overflow()">
        <div class="tab-bar-list">
          @for (entry of view().visible; track entry.item.value) {
            <div
              class="tab-bar-entry"
              [attr.data-value]="entry.item.value"
              [attr.data-index]="entry.index"
              [attr.data-active]="entry.active ? 'true' : null"
              [attr.draggable]="reorderable() && !entry.disabled ? true : null"
            >
              <a
                class="tab-bar-tab"
                [attr.href]="entry.href ?? null"
                [attr.data-value]="entry.item.value"
                [attr.data-active]="entry.active ? 'true' : null"
                [attr.data-disabled]="entry.disabled ? 'true' : null"
                [attr.aria-current]="entry.active ? 'page' : null"
                [attr.aria-disabled]="entry.disabled ? 'true' : null"
                [attr.tabindex]="entry.disabled ? -1 : null"
                (click)="onSelect(entry.item, $event)"
              >
                {{ entry.item.label }}
                @if (entry.item.badge !== undefined && entry.item.badge !== '') {
                  <span class="tab-bar-badge">{{ entry.item.badge }}</span>
                }
              </a>
              @if (entry.closable) {
                <button
                  type="button"
                  class="tab-bar-close"
                  [attr.aria-label]="view().labels.close(entry.item.label)"
                  (click)="onClose(entry.item, $event)"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                    <path d="M18 6L6 18M6 6l12 12" />
                  </svg>
                </button>
              }
            </div>
          }
        </div>
        @if (view().overflow.length > 0) {
          <div class="tab-bar-more">
            <button
              type="button"
              class="tab-bar-more-trigger"
              aria-haspopup="menu"
              [attr.aria-expanded]="menuOpen()"
              [attr.data-has-active]="view().overflowHasActive ? 'true' : null"
              (click)="toggleMore()"
            >{{ view().labels.moreCount(view().overflow.length) }}</button>
            <div class="tab-bar-more-menu" role="menu" [attr.aria-label]="view().labels.moreMenu" [hidden]="!menuOpen()">
              @for (entry of view().overflow; track entry.item.value) {
                <div class="tab-bar-more-row">
                  <a
                    role="menuitem"
                    class="tab-bar-more-item"
                    [attr.href]="entry.href ?? null"
                    [attr.data-value]="entry.item.value"
                    [attr.data-active]="entry.active ? 'true' : null"
                    [attr.data-disabled]="entry.disabled ? 'true' : null"
                    [attr.aria-current]="entry.active ? 'page' : null"
                    [attr.aria-disabled]="entry.disabled ? 'true' : null"
                    tabindex="-1"
                    (click)="onSelect(entry.item, $event)"
                  >{{ entry.item.label }}</a>
                  @if (entry.closable) {
                    <button
                      type="button"
                      class="tab-bar-close"
                      [attr.aria-label]="view().labels.close(entry.item.label)"
                      (click)="onClose(entry.item, $event)"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                        <path d="M18 6L6 18M6 6l12 12" />
                      </svg>
                    </button>
                  }
                </div>
              }
            </div>
          </div>
        }
        @if (addable()) {
          <button type="button" class="tab-bar-add" [attr.aria-label]="view().labels.add" (click)="add.emit()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
        }
      </nav>
    } @else {
      <div #rootEl [class]="cls('tab-bar', class())" [attr.data-overflow]="overflow()">
        <div class="tab-bar-list" role="tablist" [attr.aria-label]="label()">
          @for (entry of view().visible; track entry.item.value) {
            <div
              class="tab-bar-entry"
              [attr.data-value]="entry.item.value"
              [attr.data-index]="entry.index"
              [attr.data-active]="entry.active ? 'true' : null"
              [attr.draggable]="reorderable() && !entry.disabled ? true : null"
            >
              <button
                type="button"
                role="tab"
                class="tab-bar-tab"
                [attr.data-value]="entry.item.value"
                [attr.data-active]="entry.active ? 'true' : null"
                [attr.data-disabled]="entry.disabled ? 'true' : null"
                [attr.aria-selected]="entry.active"
                [attr.aria-disabled]="entry.disabled ? 'true' : null"
                [disabled]="entry.disabled"
                [attr.tabindex]="entry.active ? 0 : -1"
                (click)="onSelect(entry.item, $event)"
              >
                {{ entry.item.label }}
                @if (entry.item.badge !== undefined && entry.item.badge !== '') {
                  <span class="tab-bar-badge">{{ entry.item.badge }}</span>
                }
              </button>
              @if (entry.closable) {
                <button
                  type="button"
                  class="tab-bar-close"
                  [attr.aria-label]="view().labels.close(entry.item.label)"
                  (click)="onClose(entry.item, $event)"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                    <path d="M18 6L6 18M6 6l12 12" />
                  </svg>
                </button>
              }
            </div>
          }
        </div>
        @if (view().overflow.length > 0) {
          <div class="tab-bar-more">
            <button
              type="button"
              class="tab-bar-more-trigger"
              aria-haspopup="menu"
              [attr.aria-expanded]="menuOpen()"
              [attr.data-has-active]="view().overflowHasActive ? 'true' : null"
              (click)="toggleMore()"
            >{{ view().labels.moreCount(view().overflow.length) }}</button>
            <div class="tab-bar-more-menu" role="menu" [attr.aria-label]="view().labels.moreMenu" [hidden]="!menuOpen()">
              @for (entry of view().overflow; track entry.item.value) {
                <div class="tab-bar-more-row">
                  <button
                    type="button"
                    role="menuitem"
                    class="tab-bar-more-item"
                    [attr.data-value]="entry.item.value"
                    [attr.data-active]="entry.active ? 'true' : null"
                    [attr.data-disabled]="entry.disabled ? 'true' : null"
                    [attr.aria-disabled]="entry.disabled ? 'true' : null"
                    [disabled]="entry.disabled"
                    tabindex="-1"
                    (click)="onSelect(entry.item, $event)"
                  >{{ entry.item.label }}</button>
                  @if (entry.closable) {
                    <button
                      type="button"
                      class="tab-bar-close"
                      [attr.aria-label]="view().labels.close(entry.item.label)"
                      (click)="onClose(entry.item, $event)"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                        <path d="M18 6L6 18M6 6l12 12" />
                      </svg>
                    </button>
                  }
                </div>
              }
            </div>
          </div>
        }
        @if (addable()) {
          <button type="button" class="tab-bar-add" [attr.aria-label]="view().labels.add" (click)="add.emit()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
        }
      </div>
    }
  `,
})
export class UmTabBar {
  readonly items = input<readonly TabBarItem[]>([])
  readonly label = input('Tabs')
  readonly value = input<string | undefined>(undefined)
  readonly defaultValue = input<string | undefined>(undefined)
  readonly overflow = input<TabBarOverflowMode>('more')
  readonly maxVisible = input<number | undefined>(undefined)
  readonly closable = input(false)
  readonly addable = input(false)
  readonly reorderable = input(false)
  readonly labels = input<Partial<TabBarLabels> | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly valueChange = output<string>()
  readonly select = output<TabBarSelectEvent>()
  readonly close = output<TabBarCloseEvent>()
  readonly add = output<void>()
  readonly reorder = output<TabBarReorderEvent>()

  protected readonly cls = cls
  protected readonly menuOpen = signal(false)
  private readonly internalValue = signal<string | undefined>(undefined)
  private readonly measuredSplit = signal<TabBarOverflowSplit | undefined>(undefined)
  private readonly rootEl = viewChild<ElementRef<HTMLElement>>('rootEl')
  private controller: TabBarController | undefined

  private readOptions(): TabBarOptions {
    return {
      items: this.items(),
      label: this.label(),
      value: this.value(),
      defaultValue: this.defaultValue(),
      overflow: this.overflow(),
      maxVisible: this.maxVisible(),
      closable: this.closable(),
      addable: this.addable(),
      reorderable: this.reorderable(),
      labels: this.labels(),
    }
  }

  protected readonly activeValue = computed(() =>
    resolveTabBarValue(this.items(), this.value(), this.internalValue() ?? this.defaultValue()),
  )

  protected readonly view = computed(() => {
    const options = this.readOptions()
    const fallback = computeTabBarOverflow(options.items.length, { overflow: options.overflow, maxVisible: options.maxVisible })
    const measured = this.measuredSplit()
    const split = measured && measured.visibleIndices.length + measured.overflowIndices.length === options.items.length
      ? measured
      : fallback
    return buildTabBarView(options, this.activeValue(), split)
  })

  constructor() {
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.style.display = 'contents'
    const destroyRef = inject(DestroyRef)
    afterNextRender(() => this.bindController())
    afterRenderEffect(() => {
      this.items()
      this.overflow()
      this.maxVisible()
      this.view().isLinkNav
      untracked(() => {
        if (!this.controller) this.bindController()
        else this.controller.measure()
      })
    })
    destroyRef.onDestroy(() => {
      this.controller?.disconnect()
      this.controller = undefined
    })
  }

  private bindController(): void {
    const root = this.rootEl()?.nativeElement
    if (!root) return
    this.controller?.disconnect()
    this.controller = new TabBarController({
      root,
      getOptions: () => this.readOptions(),
      onOverflowChange: split => this.measuredSplit.set(split),
      onMenuOpenChange: open => this.menuOpen.set(open),
      requestSelect: (item, event) => this.onSelect(item, event),
      requestClose: item => this.doClose(item),
      requestReorder: (fromIndex, toIndex) => {
        const item = this.items()[fromIndex]
        if (item) this.reorder.emit({ value: item.value, fromIndex, toIndex })
      },
    })
    this.controller.connect()
  }

  protected onSelect(item: TabBarItem, event?: Event): void {
    if (item.disabled) {
      event?.preventDefault()
      return
    }
    if (this.value() === undefined) this.internalValue.set(item.value)
    this.controller?.setMenuOpen(false, false)
    this.menuOpen.set(false)
    this.valueChange.emit(item.value)
    this.select.emit({ value: item.value, item, event })
  }

  private doClose(item: TabBarItem): void {
    if (this.value() === undefined) {
      this.internalValue.set(nextTabAfterClose(this.items(), item.value, this.activeValue()))
    }
    this.close.emit({ value: item.value, item })
  }

  protected onClose(item: TabBarItem, event: MouseEvent): void {
    event.stopPropagation()
    this.doClose(item)
    this.controller?.announceClose(item)
  }

  protected toggleMore(): void {
    const next = !this.menuOpen()
    this.controller?.setMenuOpen(next, false)
    this.menuOpen.set(next)
    if (next) queueMicrotask(() => this.controller?.focusMenuItem(0))
  }
}
