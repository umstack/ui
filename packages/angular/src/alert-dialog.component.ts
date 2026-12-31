import '@umstack/core/css/alert-dialog'
import {
  ChangeDetectionStrategy,
  Component,
  input,
  model,
  viewChild,
} from '@angular/core'
import type { ElementRef, OutputRef } from '@angular/core'
import type { AlertDialogSize, ModalPlacement, ModalBackdrop, OverlayPriority, OverlayQueue, SemanticColor } from '@umstack/core'
import { bindDialog } from './dialog-binding.js'
import { injectI18n } from './i18n.js'

@Component({
  selector: 'um-alert-dlg',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog
      #dialogEl
      [attr.id]="dialogId() ?? null"
      class="alert-dialog"
      role="alertdialog"
      [attr.dir]="i18n().hasProvider ? i18n().direction : null"
      [attr.data-size]="size()"
      [attr.data-placement]="placement()"
      [attr.data-backdrop]="backdrop()"
      [attr.data-disable-animation]="disableAnimation() ? '' : null"
    >
      <ng-content />
    </dialog>
  `,
})
export class UmAlertDialog {
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' })
  readonly ariaLabelledby = input<string | undefined>(undefined, { alias: 'aria-labelledby' })
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' })
  /** Id of the `<dialog>`, for buttons with `commandfor`. */
  readonly dialogId = input<string>()
  readonly open = model(false)
  readonly openChange: OutputRef<boolean> = this.open
  size = input<AlertDialogSize>('sm')
  placement = input<ModalPlacement>('center')
  backdrop = input<ModalBackdrop>('opaque')
  noDismiss = input(false)
  noKeyboardDismiss = input(true)
  queue = input<boolean | OverlayQueue | undefined>(undefined)
  queuePriority = input<OverlayPriority | undefined>(undefined)
  disableAnimation = input(false)

  private readonly dialogEl = viewChild.required<ElementRef<HTMLDialogElement>>('dialogEl')
  protected readonly i18n = injectI18n()

  constructor() {
    bindDialog(this.dialogEl, this.open, () => ({
      dismissable: !this.noDismiss(),
      keyboardDismissDisabled: this.noKeyboardDismiss(),
      queue: this.queue(),
      queuePriority: this.queuePriority(),
      label: this.ariaLabel(),
      labelledBy: this.ariaLabelledby(),
      describedBy: this.ariaDescribedby(),
      headingSelector: '.alert-dialog-heading',
      bodySelector: '.alert-dialog-body',
    }))
  }
}

@Component({
  selector: 'um-alert-dlg-header',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="alert-dialog-header">
      <ng-content />
    </header>
  `,
})
export class UmAlertDialogHeader {}

@Component({
  selector: 'um-alert-dlg-heading',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 class="alert-dialog-heading">
      <ng-content />
    </h2>
  `,
})
export class UmAlertDialogHeading {}

@Component({
  selector: 'um-alert-dlg-body',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="alert-dialog-body">
      <ng-content />
    </div>
  `,
})
export class UmAlertDialogBody {}

@Component({
  selector: 'um-alert-dlg-footer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <footer class="alert-dialog-footer">
      <ng-content />
    </footer>
  `,
})
export class UmAlertDialogFooter {}

@Component({
  selector: 'um-alert-dlg-icon',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="alert-dialog-icon" [attr.data-status]="status()" aria-hidden="true">
      <ng-content />
    </div>
  `,
})
export class UmAlertDialogIcon {
  status = input<SemanticColor>('default')
}
