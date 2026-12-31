import '@umstack/core/css/dropdown'
import '@umstack/core/css/button'
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core'
import { bindOverlay } from './overlay.js'
import { injectI18n } from './i18n.js'

let dropdownCounter = 0

function getEnabledItems(menuEl: HTMLElement | null): HTMLElement[] {
  if (!menuEl) return []
  return Array.from(menuEl.querySelectorAll<HTMLElement>('.dropdown-item:not([data-disabled]):not(:disabled)'))
}

function focusItem(menuEl: HTMLElement | null, index: number): void {
  const list = getEnabledItems(menuEl)
  if (list.length === 0) return
  list[(index + list.length) % list.length]!.focus()
}

@Component({
  selector: 'um-dropdown',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <span #triggerSlot style="display: contents"><ng-content select="[trigger]" /></span>
    @if (trigger()) {
      <button
        #fallbackTrigger
        [id]="triggerId"
        type="button"
        class="dropdown-trigger btn"
        data-variant="flat"
        data-color="default"
        [attr.popovertarget]="!overlay.controlled() ? menuId : null"
        [attr.aria-controls]="menuId"
        aria-haspopup="menu"
        [attr.aria-expanded]="overlay.isOpen() ? 'true' : 'false'"
        [attr.data-open]="overlay.isOpen() ? 'true' : null"
      >
        {{ trigger() }}
      </button>
    }
    <div
      #menuEl
      [id]="menuId"
      class="dropdown"
      [attr.dir]="i18n().hasProvider ? i18n().direction : null"
      [attr.popover]="overlay.controlled() ? 'manual' : 'auto'"
      role="menu"
      [attr.aria-labelledby]="overlay.hasTrigger() ? (overlay.triggerId() ?? null) : null"
      [attr.data-disable-animation]="disableAnimation() ? '' : null"
      (click)="onMenuClick($event)"
      (keydown)="onMenuKeyDown($event)"
    >
      <ng-content />
    </div>
  `,
})
export class UmDropdown {
  readonly open = input<boolean | undefined>(undefined)
  readonly defaultOpen = input(false)
  readonly closeOnSelect = input(true)
  readonly disableAnimation = input(false)
  readonly trigger = input<string | undefined>(undefined)

  readonly openChange = output<boolean>()

  private readonly menuElRef = viewChild<ElementRef<HTMLElement>>('menuEl')
  private readonly triggerSlotRef = viewChild<ElementRef<HTMLElement>>('triggerSlot')
  private readonly fallbackTriggerRef = viewChild<ElementRef<HTMLButtonElement>>('fallbackTrigger')
  private pendingFocusIndex = 0

  readonly menuId: string
  readonly triggerId: string
  protected readonly i18n = injectI18n()
  protected readonly overlay

  constructor() {
    const count = dropdownCounter++
    this.menuId = `um-dropdown-${count}`
    this.triggerId = `um-dropdown-trigger-${count}`
    const menuIdSignal = signal(this.menuId)

    this.overlay = bindOverlay({
      open: this.open,
      defaultOpen: this.defaultOpen,
      popupEl: this.menuElRef,
      triggerSlotEl: this.triggerSlotRef,
      fallbackTriggerEl: this.fallbackTriggerRef,
      triggerClassName: 'dropdown-trigger',
      popupId: menuIdSignal,
      fallbackTriggerId: this.triggerId,
      hasPopup: () => 'menu',
      labelPopupFromTrigger: true,
      onOpenChange: (next) => this.openChange.emit(next),
      onOpen: () => {
        const index = this.pendingFocusIndex
        this.pendingFocusIndex = 0
        focusItem(this.overlay.getPopup(), index)
      },
      onTriggerKeyDown: (event) => this.onTriggerKeyDown(event),
    })
  }

  private closeMenu(restoreFocus: boolean): void {
    this.overlay.requestClose()
    if (restoreFocus) this.overlay.getTrigger()?.focus()
  }

  private onTriggerKeyDown(event: KeyboardEvent): void {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    event.preventDefault()
    const targetIndex = event.key === 'ArrowDown' ? 0 : -1
    const menuEl = this.overlay.getPopup()
    if (menuEl?.matches(':popover-open')) {
      focusItem(menuEl, targetIndex)
    } else {
      this.pendingFocusIndex = targetIndex
      this.overlay.requestOpen()
    }
  }

  protected onMenuClick(event: Event): void {
    if (!this.closeOnSelect()) return
    const item = (event.target as Element | null)?.closest?.('.dropdown-item')
    if (!item || item.hasAttribute('data-disabled') || (item as HTMLButtonElement).disabled) return
    this.closeMenu(true)
  }

  protected onMenuKeyDown(event: KeyboardEvent): void {
    const menuEl = this.overlay.getPopup()
    const list = getEnabledItems(menuEl)
    const index = list.indexOf(document.activeElement as HTMLElement)
    switch (event.key) {
      case 'ArrowDown':
        focusItem(menuEl, index + 1)
        break
      case 'ArrowUp':
        focusItem(menuEl, index < 0 ? -1 : index - 1)
        break
      case 'Home':
        focusItem(menuEl, 0)
        break
      case 'End':
        focusItem(menuEl, -1)
        break
      case 'Escape':
        this.closeMenu(true)
        break
      case 'Enter':
      case ' ':
        if (index >= 0) list[index]!.click()
        break
      case 'Tab':
        this.closeMenu(false)
        return
      default:
        return
    }
    event.preventDefault()
    event.stopPropagation()
  }
}

@Component({
  selector: 'um-dropdown-item',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <button
      type="button"
      [disabled]="disabled()"
      class="dropdown-item"
      role="menuitem"
      [attr.aria-disabled]="disabled() ? 'true' : null"
      [tabIndex]="-1"
      [attr.data-active]="active() ? 'true' : null"
      [attr.data-disabled]="disabled() ? 'true' : null"
      [attr.data-danger]="danger() ? 'true' : null"
    >
      <ng-content />
    </button>
  `,
})
export class UmDropdownItem {
  readonly active = input(false)
  readonly disabled = input(false)
  readonly danger = input(false)
}
