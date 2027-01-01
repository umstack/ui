import '@umstack/core/css/tab-bar'
import { NgTemplateOutlet } from '@angular/common'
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
  signal,
  untracked,
  viewChild,
} from '@angular/core'
import {
  buildTabBarView,
  cls,
  nextTabAfterClose,
  reorderTabBarItems,
  resolveTabBarValue,
  TabBarController,
  type TabBarItem,
  type TabBarLabels,
  type TabBarOptions,
  type TabBarOverflowMode,
  type TabBarReorderEvent,
} from '@umstack/core'
import { injectI18n } from './i18n.js'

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
  imports: [NgTemplateOutlet],
  template: `
    @if (view().isLinkNav) {
      <nav #rootEl [class]="cls('tab-bar', class())" [attr.aria-label]="name()" [attr.data-overflow]="overflow()">
        <ng-container [ngTemplateOutlet]="content" />
      </nav>
    } @else {
      <div #rootEl [class]="cls('tab-bar', class())" [attr.data-overflow]="overflow()">
        <ng-container [ngTemplateOutlet]="content" />
      </div>
    }

    <ng-template #tabText let-item>{{ item.label }}@if (item.badge !== undefined && item.badge !== '') {<span class="tab-bar-badge">{{ item.badge }}</span>}</ng-template>

    <ng-template #content>
      <div class="tab-bar-list" [attr.role]="view().isLinkNav ? null : 'tablist'" [attr.aria-label]="view().isLinkNav ? null : name()">
        @for (entry of view().entries; track entry.item.value) {
          <div
            class="tab-bar-entry"
            [attr.data-value]="entry.item.value"
            [attr.data-active]="entry.active ? 'true' : null"
            [attr.draggable]="reorderable() && !entry.disabled ? true : null"
            [hidden]="entry.hidden"
          >
            @if (entry.item.href !== undefined) {
              <a
                class="tab-bar-tab"
                [attr.href]="entry.href ?? null"
                [attr.data-value]="entry.item.value"
                [attr.data-active]="entry.active ? 'true' : null"
                [attr.data-disabled]="entry.disabled ? 'true' : null"
                [attr.aria-current]="entry.active ? 'page' : null"
                [attr.aria-disabled]="entry.disabled ? 'true' : null"
                [attr.tabindex]="entry.disabled ? -1 : null"
              ><ng-container [ngTemplateOutlet]="tabText" [ngTemplateOutletContext]="{ $implicit: entry.item }" /></a>
            } @else {
              <button
                type="button"
                role="tab"
                class="tab-bar-tab"
                [attr.data-value]="entry.item.value"
                [attr.data-active]="entry.active ? 'true' : null"
                [attr.data-disabled]="entry.disabled ? 'true' : null"
                [attr.aria-selected]="entry.active"
                [attr.aria-controls]="entry.item.panelId ?? null"
                [attr.aria-disabled]="entry.disabled ? 'true' : null"
                [disabled]="entry.disabled"
                [attr.tabindex]="entry.tabStop ? 0 : -1"
              ><ng-container [ngTemplateOutlet]="tabText" [ngTemplateOutletContext]="{ $implicit: entry.item }" /></button>
            }
            @if (entry.closable) {
              <button
                type="button"
                class="tab-bar-close"
                [attr.aria-label]="view().labels.close(entry.item.label)"
                [attr.aria-hidden]="view().isLinkNav ? null : 'true'"
                [attr.tabindex]="view().isLinkNav ? null : -1"
              ><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12" /></svg></button>
            }
          </div>
        }
      </div>

      @if (overflow() === 'more') {
        <div class="tab-bar-more" [hidden]="view().overflow.length === 0">
          <button type="button" class="tab-bar-more-trigger" aria-haspopup="menu" [attr.aria-expanded]="menuOpen()">{{ view().labels.moreCount(view().overflow.length) }}</button>
          <div class="tab-bar-more-menu" role="menu" [attr.aria-label]="view().labels.moreMenu" [hidden]="!menuOpen()">
            @for (entry of view().overflow; track entry.item.value) {
              <div class="tab-bar-more-row" [attr.data-value]="entry.item.value" role="none">
                @if (entry.item.href !== undefined) {
                  <a
                    role="menuitem"
                    class="tab-bar-more-item"
                    [attr.href]="entry.href ?? null"
                    [attr.data-value]="entry.item.value"
                    [attr.data-disabled]="entry.disabled ? 'true' : null"
                    [attr.aria-disabled]="entry.disabled ? 'true' : null"
                    tabindex="-1"
                  ><ng-container [ngTemplateOutlet]="tabText" [ngTemplateOutletContext]="{ $implicit: entry.item }" /></a>
                } @else {
                  <button
                    type="button"
                    role="menuitem"
                    class="tab-bar-more-item"
                    [attr.data-value]="entry.item.value"
                    [attr.data-disabled]="entry.disabled ? 'true' : null"
                    [attr.aria-disabled]="entry.disabled ? 'true' : null"
                    [disabled]="entry.disabled"
                    tabindex="-1"
                  ><ng-container [ngTemplateOutlet]="tabText" [ngTemplateOutletContext]="{ $implicit: entry.item }" /></button>
                }
                @if (entry.closable) {
                  <button type="button" class="tab-bar-close" [attr.aria-label]="view().labels.close(entry.item.label)" aria-hidden="true" tabindex="-1"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12" /></svg></button>
                }
              </div>
            }
          </div>
        </div>
      }

      @if (view().current; as current) {
        @if (reorderable() || view().closeCurrent) {
          <div class="tab-bar-actions" [attr.data-value]="current.item.value">
            @if (reorderable()) {
              <button
                type="button"
                class="tab-bar-move-btn"
                data-step="-1"
                [attr.aria-label]="view().labels.movePrevious(current.item.label)"
                [attr.aria-disabled]="current.canMovePrev ? null : 'true'"
              ><svg class="um-mirror-rtl" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg></button>
              <button
                type="button"
                class="tab-bar-move-btn"
                data-step="1"
                [attr.aria-label]="view().labels.moveNext(current.item.label)"
                [attr.aria-disabled]="current.canMoveNext ? null : 'true'"
              ><svg class="um-mirror-rtl" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg></button>
            }
            @if (view().closeCurrent) {
              <button type="button" class="tab-bar-close tab-bar-close-current" [attr.aria-label]="view().labels.close(current.item.label)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12" /></svg></button>
            }
          </div>
        }
      }

      @if (addable()) {
        <button type="button" class="tab-bar-add" [attr.aria-label]="view().labels.add"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg></button>
      }
    </ng-template>
  `,
})
export class UmTabBar {
  readonly items = input<readonly TabBarItem[]>([])
  readonly label = input<string | undefined>(undefined)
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
  private readonly i18n = injectI18n()
  protected readonly name = computed(() => this.label() ?? this.i18n().t('tabBar.label', 'Tabs'))
  protected readonly menuOpen = signal(false)
  private readonly internalValue = signal<string | undefined>(undefined)
  private readonly visibleCount = signal<number | undefined>(undefined)
  private readonly rootEl = viewChild<ElementRef<HTMLElement>>('rootEl')
  private controller: TabBarController | undefined
  private root: HTMLElement | undefined

  private readOptions(): TabBarOptions {
    return {
      items: this.items(),
      label: this.name(),
      value: this.value(),
      defaultValue: this.defaultValue(),
      overflow: this.overflow(),
      maxVisible: this.maxVisible(),
      closable: this.closable(),
      addable: this.addable(),
      reorderable: this.reorderable(),
      labels: this.labels(),
      i18n: this.i18n(),
    }
  }

  protected readonly view = computed(() =>
    buildTabBarView(
      this.readOptions(),
      resolveTabBarValue(this.items(), this.value(), this.internalValue() ?? this.defaultValue()),
      this.visibleCount(),
    ),
  )

  constructor() {
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.style.display = 'contents'
    afterRenderEffect(() => {
      const root = this.rootEl()?.nativeElement
      this.view()
      this.menuOpen()
      untracked(() => {
        if (root && root !== this.root) this.bindController(root)
        else this.controller?.sync()
      })
    })
    inject(DestroyRef).onDestroy(() => this.controller?.disconnect())
  }

  // A bar of links and a tab list have different root elements.
  private bindController(root: HTMLElement): void {
    this.controller?.disconnect()
    this.root = root
    this.controller = new TabBarController({
      root,
      getOptions: () => untracked(() => this.readOptions()),
      getValue: () => untracked(() => this.internalValue() ?? this.defaultValue()),
      setValue: value => this.internalValue.set(value),
      onVisibleCountChange: count => this.visibleCount.set(count),
      onMenuOpenChange: open => this.menuOpen.set(open),
      onSelect: (item, event) => {
        this.valueChange.emit(item.value)
        this.select.emit({ value: item.value, item, event })
      },
      onClose: item => this.close.emit({ value: item.value, item }),
      onAdd: () => this.add.emit(),
      onReorder: event => this.reorder.emit(event),
    })
    this.controller.connect()
  }
}
