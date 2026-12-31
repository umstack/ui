import '@umstack/core/css/drawer'
import {
  ChangeDetectionStrategy,
  Component,
  input,
  model,
  viewChild,
} from '@angular/core'
import type { ElementRef, OutputRef } from '@angular/core'
import type { DrawerSize, DrawerPlacement, OverlayPriority, OverlayQueue } from '@umstack/core'
import { bindDialog } from './dialog-binding.js'
import { injectI18n } from './i18n.js'

@Component({
  selector: 'um-drw',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog
      #dialogEl
      [attr.id]="dialogId() ?? null"
      class="drawer"
      [attr.dir]="i18n().hasProvider ? i18n().direction : null"
      [attr.data-placement]="placement()"
      [attr.data-size]="size()"
      [attr.data-non-modal]="nonModal() ? '' : null"
      [attr.data-disable-animation]="disableAnimation() ? '' : null"
    >
      @if (!hideCloseButton()) {
        <button
          type="button"
          class="drawer-close"
          [attr.aria-label]="i18n().t('dialog.close', 'Close')"
          data-dialog-close
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      }
      <ng-content />
    </dialog>
  `,
})
export class UmDrawer {
  /** Id of the `<dialog>`, for buttons with `commandfor`. */
  readonly dialogId = input<string>()
  readonly open = model(false)
  readonly openChange: OutputRef<boolean> = this.open
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' })
  readonly ariaLabelledby = input<string | undefined>(undefined, { alias: 'aria-labelledby' })
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' })
  placement = input<DrawerPlacement>('right')
  size = input<DrawerSize>()
  noDismiss = input(false)
  hideCloseButton = input(false)
  nonModal = input(false)
  queue = input<boolean | OverlayQueue | undefined>(undefined)
  queuePriority = input<OverlayPriority | undefined>(undefined)
  disableAnimation = input(false)

  private readonly dialogEl = viewChild.required<ElementRef<HTMLDialogElement>>('dialogEl')
  protected readonly i18n = injectI18n()

  constructor() {
    bindDialog(this.dialogEl, this.open, () => ({
      dismissable: !this.noDismiss(),
      keyboardDismissDisabled: this.noDismiss(),
      modal: !this.nonModal(),
      queue: this.queue(),
      queuePriority: this.queuePriority(),
      label: this.ariaLabel(),
      labelledBy: this.ariaLabelledby(),
      describedBy: this.ariaDescribedby(),
      headingSelector: '.drawer-header',
      bodySelector: '.drawer-body',
    }))
  }

  closeDrawer() {
    this.open.set(false)
  }
}

@Component({
  selector: 'um-drw-header',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="drawer-header">
      <ng-content />
    </header>
  `,
})
export class UmDrawerHeader {}

@Component({
  selector: 'um-drw-body',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="drawer-body">
      <ng-content />
    </div>
  `,
})
export class UmDrawerBody {}

@Component({
  selector: 'um-drw-footer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <footer class="drawer-footer">
      <ng-content />
    </footer>
  `,
})
export class UmDrawerFooter {}
