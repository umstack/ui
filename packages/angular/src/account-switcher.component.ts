import '@umstack/core/css/account-switcher'
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core'
import {
  AccountSwitcherController,
  buildAccountSwitcherView,
  cls,
  resolveAccountSwitcherValue,
  type AccountSwitcherAction,
  type AccountSwitcherItem,
  type AccountSwitcherLabels,
  type AccountSwitcherOptions,
} from '@umstack/core'

export type { AccountSwitcherAction, AccountSwitcherItem, AccountSwitcherLabels, AccountSwitcherOptions }

export interface AccountSwitcherSelectEvent {
  value: string
  item: AccountSwitcherItem
  event?: Event
}

export interface AccountSwitcherActionEvent {
  value: string
  action: AccountSwitcherAction
  event?: Event
}

@Component({
  selector: 'um-account-switcher',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div #rootEl [class]="cls('account-switcher', class())">
      <button
        type="button"
        class="account-switcher-trigger"
        aria-haspopup="menu"
        [attr.aria-expanded]="open()"
        (click)="toggleOpen()"
      >
        <span class="account-switcher-avatar" aria-hidden="true">
          @if (view().activeItem?.avatar; as src) {
            <img [src]="src" alt="" />
          } @else {
            {{ view().activeInitials }}
          }
        </span>
        <span class="account-switcher-meta">
          <span class="account-switcher-name">{{ view().activeItem?.name ?? triggerLabel() }}</span>
          @if (view().activeItem?.subtitle; as sub) {
            <span class="account-switcher-subtitle">{{ sub }}</span>
          }
        </span>
        <svg class="account-switcher-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      <div class="account-switcher-panel" role="menu" [attr.aria-label]="triggerLabel()" [hidden]="!open()">
        @if (view().showSearch) {
          <input
            type="search"
            class="account-switcher-search"
            [attr.aria-label]="view().labels.search"
            [attr.placeholder]="view().labels.search"
            [value]="query()"
            (input)="onQueryInput($event)"
          />
        }
        @if (view().totalMatches === 0) {
          <p class="account-switcher-empty">{{ view().labels.empty }}</p>
        } @else {
          @for (group of view().groups; track group.name || '__default') {
            <div class="account-switcher-group" role="group" [attr.aria-label]="group.name || null">
              @if (group.name) {
                <div class="account-switcher-group-label">{{ group.name }}</div>
              }
              @for (entry of group.items; track entry.item.value) {
                @if (entry.item.href !== undefined) {
                  <a
                    role="menuitemradio"
                    [attr.aria-checked]="entry.active"
                    class="account-switcher-option"
                    [attr.href]="entry.href ?? null"
                    [attr.data-value]="entry.item.value"
                    [attr.data-active]="entry.active ? 'true' : null"
                    [attr.data-disabled]="entry.disabled ? 'true' : null"
                    [attr.aria-disabled]="entry.disabled ? 'true' : null"
                    tabindex="-1"
                    (click)="onSelect(entry.item, $event)"
                  >
                    <span class="account-switcher-avatar" aria-hidden="true">
                      @if (entry.item.avatar; as src) { <img [src]="src" alt="" /> } @else { {{ entry.initials }} }
                    </span>
                    <span class="account-switcher-meta">
                      <span class="account-switcher-name">{{ entry.item.name }}</span>
                      @if (entry.item.subtitle; as sub) { <span class="account-switcher-subtitle">{{ sub }}</span> }
                    </span>
                    @if (entry.item.badge; as b) { <span class="account-switcher-badge">{{ b }}</span> }
                    @if (entry.active) {
                      <svg class="account-switcher-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                        <path d="M20 6L9 17l-5-5" />
                      </svg>
                    }
                  </a>
                } @else {
                  <button
                    type="button"
                    role="menuitemradio"
                    [attr.aria-checked]="entry.active"
                    class="account-switcher-option"
                    [attr.data-value]="entry.item.value"
                    [attr.data-active]="entry.active ? 'true' : null"
                    [attr.data-disabled]="entry.disabled ? 'true' : null"
                    [attr.aria-disabled]="entry.disabled ? 'true' : null"
                    [disabled]="entry.disabled"
                    tabindex="-1"
                    (click)="onSelect(entry.item, $event)"
                  >
                    <span class="account-switcher-avatar" aria-hidden="true">
                      @if (entry.item.avatar; as src) { <img [src]="src" alt="" /> } @else { {{ entry.initials }} }
                    </span>
                    <span class="account-switcher-meta">
                      <span class="account-switcher-name">{{ entry.item.name }}</span>
                      @if (entry.item.subtitle; as sub) { <span class="account-switcher-subtitle">{{ sub }}</span> }
                    </span>
                    @if (entry.item.badge; as b) { <span class="account-switcher-badge">{{ b }}</span> }
                    @if (entry.active) {
                      <svg class="account-switcher-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                        <path d="M20 6L9 17l-5-5" />
                      </svg>
                    }
                  </button>
                }
              }
            </div>
          }
        }
        @if (view().actions.length > 0) {
          <div class="account-switcher-actions" role="group" [attr.aria-label]="view().labels.actions">
            @for (entry of view().actions; track entry.action.value) {
              @if (entry.action.href !== undefined) {
                <a
                  role="menuitem"
                  class="account-switcher-action"
                  [attr.href]="entry.href ?? null"
                  [attr.data-action]="entry.action.value"
                  [attr.data-disabled]="entry.disabled ? 'true' : null"
                  [attr.aria-disabled]="entry.disabled ? 'true' : null"
                  tabindex="-1"
                  (click)="onActionClick(entry.action, $event)"
                >{{ entry.action.label }}</a>
              } @else {
                <button
                  type="button"
                  role="menuitem"
                  class="account-switcher-action"
                  [attr.data-action]="entry.action.value"
                  [attr.data-disabled]="entry.disabled ? 'true' : null"
                  [attr.aria-disabled]="entry.disabled ? 'true' : null"
                  [disabled]="entry.disabled"
                  tabindex="-1"
                  (click)="onActionClick(entry.action, $event)"
                >{{ entry.action.label }}</button>
              }
            }
          </div>
        }
      </div>
    </div>
  `,
})
export class UmAccountSwitcher {
  readonly items = input<readonly AccountSwitcherItem[]>([])
  readonly actions = input<readonly AccountSwitcherAction[] | undefined>(undefined)
  readonly value = input<string | undefined>(undefined)
  readonly defaultValue = input<string | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly searchable = input<boolean | undefined>(undefined)
  readonly labels = input<Partial<AccountSwitcherLabels> | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly valueChange = output<string>()
  readonly select = output<AccountSwitcherSelectEvent>()
  readonly action = output<AccountSwitcherActionEvent>()

  protected readonly cls = cls
  protected readonly open = signal(false)
  protected readonly query = signal('')
  private readonly internalValue = signal<string | undefined>(undefined)
  private readonly rootEl = viewChild.required<ElementRef<HTMLDivElement>>('rootEl')
  private controller: AccountSwitcherController | undefined

  protected readonly activeValue = computed(() =>
    resolveAccountSwitcherValue(this.items(), this.value(), this.internalValue() ?? this.defaultValue()),
  )
  protected readonly view = computed(() =>
    buildAccountSwitcherView(
      {
        items: this.items(),
        actions: this.actions(),
        value: this.value(),
        defaultValue: this.defaultValue(),
        label: this.label(),
        searchable: this.searchable(),
        labels: this.labels(),
      },
      this.activeValue(),
      this.query(),
    ),
  )
  protected readonly triggerLabel = computed(() => this.label() ?? this.view().labels.switcher)

  constructor() {
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.style.display = 'contents'
    const destroyRef = inject(DestroyRef)
    afterNextRender(() => {
      this.controller = new AccountSwitcherController({
        root: this.rootEl().nativeElement,
        onOpenChange: next => {
          this.open.set(next)
          if (!next) this.query.set('')
        },
        getLabels: () => this.view().labels,
      })
      this.controller.connect()
      destroyRef.onDestroy(() => {
        this.controller?.disconnect()
        this.controller = undefined
      })
    })
  }

  protected toggleOpen(): void {
    this.controller?.setOpen(!this.open(), false)
  }

  protected onQueryInput(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value)
  }

  protected onSelect(item: AccountSwitcherItem, event: MouseEvent): void {
    if (item.disabled) {
      event.preventDefault()
      return
    }
    if (this.value() === undefined) this.internalValue.set(item.value)
    this.controller?.announceSelection(item.name)
    this.controller?.setOpen(false, false)
    this.open.set(false)
    this.query.set('')
    this.valueChange.emit(item.value)
    this.select.emit({ value: item.value, item, event })
  }

  protected onActionClick(action: AccountSwitcherAction, event: MouseEvent): void {
    if (action.disabled) {
      event.preventDefault()
      return
    }
    this.controller?.setOpen(false, false)
    this.open.set(false)
    this.query.set('')
    this.action.emit({ value: action.value, action, event })
  }
}
