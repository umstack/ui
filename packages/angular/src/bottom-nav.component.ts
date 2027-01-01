import '@umstack/core/css/bottom-nav'
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core'
import {
  acceptsSelection,
  cls,
  handleBottomNavKeyDown,
  resolveBottomNavValue,
  safeNavigationHref,
  type BottomNavItem,
  type BottomNavOptions,
  type BottomNavPosition,
} from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { BottomNavItem, BottomNavOptions, BottomNavPosition }

export interface BottomNavSelectEvent {
  value: string
  item: BottomNavItem
  event: Event
}

@Component({
  selector: 'um-bottom-nav',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav
      [class]="cls('bottom-nav', class())"
      [attr.aria-label]="label() ?? i18n().t('navigation.bottom', 'Bottom navigation')"
      [attr.data-position]="position()"
      (keydown)="onKeyDown($event)"
    >
      <ul class="bottom-nav-list">
        @for (item of items(); track item.value) {
          <li class="bottom-nav-entry">
            @if (item.href !== undefined) {
              <a
                class="bottom-nav-item"
                [attr.href]="item.disabled ? null : safeHref(item.href)"
                [attr.data-value]="item.value"
                [attr.data-active]="isActive(item) ? 'true' : null"
                [attr.data-disabled]="item.disabled ? 'true' : null"
                [attr.aria-current]="isActive(item) ? 'page' : null"
                [attr.aria-disabled]="item.disabled ? 'true' : null"
                [attr.tabindex]="item.disabled ? -1 : null"
                (click)="onActivate(item, $event)"
              >
                <span class="bottom-nav-icon-wrap">
                  @if (item.icon) {
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path [attr.d]="item.icon" />
                    </svg>
                  }
                  @if (item.badge !== undefined && item.badge !== '') {
                    <span class="bottom-nav-badge" aria-hidden="true">{{ item.badge }}</span>
                  }
                </span>
                <span class="bottom-nav-label">{{ item.label }}</span>
                @if (item.badge !== undefined && item.badge !== '') {
                  <span class="bottom-nav-sr"> ({{ item.badgeLabel ?? item.badge }})</span>
                }
              </a>
            } @else {
              <button
                type="button"
                class="bottom-nav-item"
                [attr.data-value]="item.value"
                [attr.data-active]="isActive(item) ? 'true' : null"
                [attr.data-disabled]="item.disabled ? 'true' : null"
                [attr.aria-current]="isActive(item) ? 'page' : null"
                [attr.aria-disabled]="item.disabled ? 'true' : null"
                [disabled]="item.disabled ?? false"
                (click)="onActivate(item, $event)"
              >
                <span class="bottom-nav-icon-wrap">
                  @if (item.icon) {
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path [attr.d]="item.icon" />
                    </svg>
                  }
                  @if (item.badge !== undefined && item.badge !== '') {
                    <span class="bottom-nav-badge" aria-hidden="true">{{ item.badge }}</span>
                  }
                </span>
                <span class="bottom-nav-label">{{ item.label }}</span>
                @if (item.badge !== undefined && item.badge !== '') {
                  <span class="bottom-nav-sr"> ({{ item.badgeLabel ?? item.badge }})</span>
                }
              </button>
            }
          </li>
        }
      </ul>
    </nav>
  `,
})
export class UmBottomNav {
  readonly items = input<readonly BottomNavItem[]>([])
  readonly label = input<string | undefined>(undefined)
  readonly value = input<string | undefined>(undefined)
  readonly defaultValue = input<string | undefined>(undefined)
  readonly position = input<BottomNavPosition>('sticky')
  readonly class = input<string | undefined>(undefined)

  readonly valueChange = output<string>()
  readonly select = output<BottomNavSelectEvent>()

  protected readonly cls = cls
  protected readonly i18n = injectI18n()
  private readonly internalValue = signal<string | undefined>(undefined)

  constructor() {
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.style.display = 'contents'
  }

  protected readonly activeValue = computed(() =>
    resolveBottomNavValue(this.items(), this.value(), this.internalValue() ?? this.defaultValue()),
  )

  protected safeHref(href: string | undefined): string | null {
    return safeNavigationHref(href) ?? null
  }

  protected isActive(item: BottomNavItem): boolean {
    return !item.disabled && item.value === this.activeValue()
  }

  protected onKeyDown(event: KeyboardEvent): void {
    handleBottomNavKeyDown(event, event.currentTarget as HTMLElement)
  }

  protected onActivate(item: BottomNavItem, event: MouseEvent): void {
    if (!acceptsSelection(event, item.disabled)) return
    if (this.value() === undefined) this.internalValue.set(item.value)
    this.valueChange.emit(item.value)
    this.select.emit({ value: item.value, item, event })
  }
}
