import '@umstack/core/css/popover'
import '@umstack/core/css/button'
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  input,
  output,
  viewChild,
} from '@angular/core'
import type { PopoverPlacement } from '@umstack/core'
import { bindOverlay } from './overlay.js'
import { injectI18n } from './i18n.js'

export type PopoverRole = 'dialog' | 'menu' | 'listbox' | 'tooltip' | 'alertdialog' | 'tree'

let popoverCounter = 0

function resolveAriaHasPopup(role: string): string | undefined {
  if (role === 'tooltip') return undefined
  if (role === 'alertdialog') return 'dialog'
  return role
}

@Component({
  selector: 'um-popover',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <span #triggerSlot style="display: contents"><ng-content select="[trigger]" /></span>
    @if (trigger()) {
      <button
        #fallbackTrigger
        type="button"
        class="popover-trigger btn"
        data-variant="flat"
        data-color="default"
        [attr.popovertarget]="!overlay.controlled() ? resolvedId() : null"
        [attr.aria-controls]="resolvedId()"
        [attr.aria-haspopup]="ariaHasPopup() ?? null"
        [attr.aria-expanded]="overlay.isOpen() ? 'true' : 'false'"
        [attr.data-open]="overlay.isOpen() ? 'true' : null"
      >
        {{ trigger() }}
      </button>
    }
    <div
      #popoverEl
      [id]="resolvedId()"
      class="popover"
      [attr.dir]="i18n().hasProvider ? i18n().direction : null"
      [attr.popover]="overlay.controlled() ? 'manual' : 'auto'"
      [attr.role]="popoverRole()"
      [attr.aria-label]="ariaLabel() ?? null"
      [attr.aria-labelledby]="ariaLabelledby() ?? null"
      [attr.aria-describedby]="ariaDescribedby() ?? null"
      [attr.data-placement]="placement()"
      [attr.data-disable-animation]="disableAnimation() ? '' : null"
    >
      @if (showArrow()) {
        <span class="popover-arrow" aria-hidden="true"></span>
      }
      <ng-content />
    </div>
  `,
})
export class UmPopover {
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' })
  readonly ariaLabelledby = input<string | undefined>(undefined, { alias: 'aria-labelledby' })
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' })
  readonly id = input<string | undefined>(undefined)
  readonly open = input<boolean | undefined>(undefined)
  readonly defaultOpen = input(false)
  readonly placement = input<PopoverPlacement>('bottom')
  readonly showArrow = input(false)
  readonly popoverRole = input<PopoverRole | string>('dialog')
  readonly disableAnimation = input(false)
  readonly trigger = input<string | undefined>(undefined)

  readonly openChange = output<boolean>()

  private readonly popoverEl = viewChild<ElementRef<HTMLElement>>('popoverEl')
  private readonly triggerSlotRef = viewChild<ElementRef<HTMLElement>>('triggerSlot')
  private readonly fallbackTriggerRef = viewChild<ElementRef<HTMLButtonElement>>('fallbackTrigger')
  private readonly autoId = `um-popover-${popoverCounter++}`

  readonly resolvedId = computed(() => this.id() || this.autoId)
  protected readonly ariaHasPopup = computed(() => resolveAriaHasPopup(this.popoverRole()))
  protected readonly i18n = injectI18n()
  protected readonly overlay

  constructor() {
    this.overlay = bindOverlay({
      open: this.open,
      defaultOpen: this.defaultOpen,
      popupEl: this.popoverEl,
      triggerSlotEl: this.triggerSlotRef,
      fallbackTriggerEl: this.fallbackTriggerRef,
      triggerClassName: 'popover-trigger',
      popupId: this.resolvedId,
      hasPopup: () => this.ariaHasPopup(),
      onOpenChange: (next) => this.openChange.emit(next),
    })
  }
}
