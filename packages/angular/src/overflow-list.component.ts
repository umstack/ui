import '@umstack/core/css/overflow-list'
import { injectI18n } from './i18n.js'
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
  OverflowListController,
  cls,
  formatOverflowCount,
  overflowListLabels,
  overflowListStyle,
  partitionOverflowItems,
  type OverflowCollapseFrom,
  type OverflowCountResult,
  type OverflowListItem,
  type OverflowListLabels,
} from '@umstack/core'

export type { OverflowCollapseFrom, OverflowListItem, OverflowListLabels }

let nextOverflowId = 0

@Component({
  selector: 'um-overflow-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <div #rootEl [class]="cls('overflow-list', class())">
      <ul
        class="overflow-list-track"
        role="list"
        [attr.aria-label]="copy().listLabel"
        [style.--overflow-list-gap]="trackStyle()['--overflow-list-gap'] ?? null"
      >
        @if (collapseFrom() === 'start') {
          <li class="overflow-list-entry" [hidden]="hiddenItems().length === 0">
            <button
              type="button"
              class="overflow-list-trigger"
              [hidden]="hiddenItems().length === 0"
              aria-haspopup="menu"
              [attr.aria-expanded]="menuOpen()"
              [attr.aria-controls]="menuId"
              [attr.aria-label]="triggerLabel()"
              (click)="toggleMenu()"
              (keydown)="onTriggerKeyDown($event)"
            >{{ triggerText() }}</button>
          </li>
        }

        @for (item of items(); track item.key) {
          <li
            class="overflow-list-entry"
            [attr.data-overflow-item]="item.key"
            [hidden]="!visibleKeys().has(item.key)"
          >
            @if (item.href && !item.disabled) {
              <a class="overflow-list-item" [href]="item.href" (click)="selectItem(item, false)">
                <span>{{ item.label }}</span>
                @if (item.badge) { <span class="overflow-list-badge">{{ item.badge }}</span> }
              </a>
            } @else {
              <button
                type="button"
                class="overflow-list-item"
                [disabled]="!!item.disabled"
                [attr.aria-disabled]="item.disabled ? 'true' : null"
                (click)="selectItem(item, false)"
              >
                <span>{{ item.label }}</span>
                @if (item.badge) { <span class="overflow-list-badge">{{ item.badge }}</span> }
              </button>
            }
          </li>
        }

        @if (collapseFrom() !== 'start') {
          <li class="overflow-list-entry" [hidden]="hiddenItems().length === 0">
            <button
              type="button"
              class="overflow-list-trigger"
              [hidden]="hiddenItems().length === 0"
              aria-haspopup="menu"
              [attr.aria-expanded]="menuOpen()"
              [attr.aria-controls]="menuId"
              [attr.aria-label]="triggerLabel()"
              (click)="toggleMenu()"
              (keydown)="onTriggerKeyDown($event)"
            >{{ triggerText() }}</button>
          </li>
        }
      </ul>

      <div
        [id]="menuId"
        class="overflow-list-menu"
        role="menu"
        [attr.aria-label]="copy().overflowMenuLabel"
        [hidden]="!menuOpen() || hiddenItems().length === 0"
        (keydown)="onMenuKeyDown($event)"
      >
        @for (item of hiddenItems(); track item.key; let idx = $index) {
          @if (item.href && !item.disabled) {
            <a
              class="overflow-list-menu-item"
              role="menuitem"
              [href]="item.href"
              [attr.tabindex]="idx === activeMenuIndex() ? 0 : -1"
              (click)="selectItem(item, true)"
            >
              <span>{{ item.label }}</span>
              @if (item.badge) { <span class="overflow-list-badge">{{ item.badge }}</span> }
            </a>
          } @else {
            <button
              type="button"
              class="overflow-list-menu-item"
              role="menuitem"
              [disabled]="!!item.disabled"
              [attr.aria-disabled]="item.disabled ? 'true' : null"
              [attr.tabindex]="idx === activeMenuIndex() ? 0 : -1"
              (click)="selectItem(item, true)"
            >
              <span>{{ item.label }}</span>
              @if (item.badge) { <span class="overflow-list-badge">{{ item.badge }}</span> }
            </button>
          }
        }
      </div>
    </div>
  `,
})
export class UmOverflowList {
  readonly items = input<readonly OverflowListItem[]>([])
  readonly label = input<string | undefined>(undefined)
  readonly gap = input<number | string | undefined>(undefined)
  readonly minVisible = input<number | undefined>(undefined)
  readonly maxVisible = input<number | undefined>(undefined)
  readonly collapseFrom = input<OverflowCollapseFrom>('end')
  readonly labels = input<Partial<OverflowListLabels> | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly itemSelect = output<{ key: string; item: OverflowListItem }>()
  readonly overflowChange = output<OverflowCountResult>()

  protected readonly cls = cls
  protected readonly menuId = `um-ng-overflow-${++nextOverflowId}`
  private readonly i18n = injectI18n()
  protected readonly copy = computed(() => overflowListLabels(this.labels(), this.label(), this.i18n()))
  protected readonly trackStyle = computed(() => overflowListStyle({ gap: this.gap() }))

  protected readonly visibleCount = signal<number | undefined>(undefined)
  protected readonly menuOpen = signal(false)
  protected readonly activeMenuIndex = signal(-1)

  private readonly effectiveVisible = computed(() => {
    const measured = this.visibleCount()
    if (measured !== undefined) return measured
    const max = this.maxVisible()
    const total = this.items().length
    return max !== undefined && Number.isFinite(max) ? Math.min(Math.max(0, Math.floor(max)), total) : total
  })

  private readonly partitioned = computed(() =>
    partitionOverflowItems(this.items(), this.effectiveVisible(), this.collapseFrom()),
  )
  protected readonly visibleKeys = computed(() => new Set(this.partitioned().visible.map(i => i.key)))
  protected readonly hiddenItems = computed(() => this.partitioned().hidden)
  protected readonly triggerText = computed(() => formatOverflowCount(this.hiddenItems().length, this.copy().moreText))
  protected readonly triggerLabel = computed(() => formatOverflowCount(this.hiddenItems().length, this.copy().overflowTriggerLabel))

  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private controller: OverflowListController | undefined

  constructor() {
    afterRenderEffect(() => {
      const node = this.rootEl().nativeElement
      // Track reactive inputs so sync re-runs when props change.
      this.items()
      this.maxVisible()
      this.minVisible()
      this.gap()
      this.collapseFrom()
      untracked(() => {
        if (!this.controller) {
          this.controller = new OverflowListController({
            getOptions: () => ({
              items: this.items(),
              label: this.label(),
              gap: this.gap(),
              minVisible: this.minVisible(),
              maxVisible: this.maxVisible(),
              collapseFrom: this.collapseFrom(),
              labels: this.labels(),
              onSelect: (key, item) => this.itemSelect.emit({ key, item }),
              onOverflowChange: result => this.overflowChange.emit(result),
            }),
            onUpdate: state => {
              this.visibleCount.set(state.visibleCount)
              this.menuOpen.set(state.menuOpen)
              this.activeMenuIndex.set(state.activeMenuIndex)
            },
          })
          this.controller.connect(node)
        } else {
          this.controller.sync()
        }
      })
    })
    inject(DestroyRef).onDestroy(() => {
      this.controller?.disconnect()
      this.controller = undefined
    })
  }

  protected toggleMenu(): void {
    this.controller?.toggleMenu()
  }

  protected onTriggerKeyDown(event: KeyboardEvent): void {
    this.controller?.handleTriggerKeyDown(event)
  }

  protected onMenuKeyDown(event: KeyboardEvent): void {
    this.controller?.handleMenuKeyDown(event)
  }

  protected selectItem(item: OverflowListItem, fromMenu: boolean): void {
    this.controller?.selectItem(item, fromMenu)
  }
}
