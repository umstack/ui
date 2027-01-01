import '@umstack/core/css/modal'
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  model,
  viewChild,
} from '@angular/core'
import type { ElementRef, OutputRef } from '@angular/core'
import type {
  ModalSize,
  ModalRadius,
  ModalPlacement,
  ModalBackdrop,
  ModalScrollBehavior,
  OverlayPriority,
  OverlayQueue,
  Shadow,
} from '@umstack/core'
import { moveIcon } from '@umstack/core'
import { bindDialog } from './dialog-binding.js'
import { injectI18n } from './i18n.js'

@Component({
  selector: 'um-mdl',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog
      #dialogEl
      [attr.id]="dialogId() ?? null"
      class="modal"
      [attr.dir]="i18n().hasProvider ? i18n().direction : null"
      [attr.data-size]="size() ?? 'md'"
      [attr.data-radius]="radius() ?? 'lg'"
      [attr.data-placement]="placement() ?? 'auto'"
      [attr.data-shadow]="shadow() ?? 'lg'"
      [attr.data-backdrop]="backdrop() ?? 'opaque'"
      [attr.data-scroll-behavior]="scrollBehavior() ?? 'normal'"
      [attr.data-dismissable]="noDismiss() ? null : ''"
      [attr.data-has-close-button]="hideCloseButton() ? null : 'true'"
      [attr.data-fullscreen-mobile]="fullScreenOnMobile() ? '' : null"
      [attr.data-movable]="movable() ? '' : null"
      [attr.data-non-modal]="nonModal() ? '' : null"
      [attr.data-disable-animation]="disableAnimation() ? '' : null"
    >
      <button type="button" class="modal-close-btn" [attr.aria-label]="i18n().t('dialog.close', 'Close')" data-dialog-close [hidden]="hideCloseButton()">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
          <path d="M18 6 6 18M6 6l12 12" />
        </svg>
      </button>
      @if (movable()) {
        <button type="button" class="modal-move-btn" [attr.aria-label]="moveText()" [attr.title]="moveText()" data-dialog-move>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path [attr.d]="moveIcon" />
          </svg>
        </button>
      }
      <ng-content />
    </dialog>
  `,
})
export class UmModal {
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' })
  readonly ariaLabelledby = input<string | undefined>(undefined, { alias: 'aria-labelledby' })
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' })
  /** Id of the `<dialog>`, for buttons with `commandfor`. */
  readonly dialogId = input<string>()
  readonly open = model(false)
  readonly openChange: OutputRef<boolean> = this.open
  size = input<ModalSize>()
  radius = input<ModalRadius>()
  placement = input<ModalPlacement>()
  shadow = input<Shadow>()
  backdrop = input<ModalBackdrop>()
  scrollBehavior = input<ModalScrollBehavior>()
  noDismiss = input(false)
  noKeyboardDismiss = input(false)
  hideCloseButton = input(false)
  /** Fill the screen on phones. */
  fullScreenOnMobile = input(false)
  /** Let people move the window by its header, or with the arrow keys and clicks of a button. No effect on phones. */
  movable = input(false)
  /** Name of the button that moves the window. */
  moveLabel = input<string | undefined>(undefined)
  /** Leave the page behind the window usable: no backdrop, no scroll lock, and Tab can leave the window. */
  nonModal = input(false)
  queue = input<boolean | OverlayQueue | undefined>(undefined)
  queuePriority = input<OverlayPriority | undefined>(undefined)
  disableAnimation = input(false)

  protected readonly moveIcon = moveIcon
  private readonly dialogEl = viewChild.required<ElementRef<HTMLDialogElement>>('dialogEl')
  protected readonly i18n = injectI18n()
  protected readonly moveText = computed(() => this.moveLabel() ?? this.i18n().t('modal.moveWindow', 'Move window'))

  constructor() {
    bindDialog(this.dialogEl, this.open, () => ({
      dismissable: !this.noDismiss(),
      keyboardDismissDisabled: this.noKeyboardDismiss(),
      modal: !this.nonModal(),
      movable: this.movable(),
      queue: this.queue(),
      queuePriority: this.queuePriority(),
      label: this.ariaLabel(),
      labelledBy: this.ariaLabelledby(),
      describedBy: this.ariaDescribedby(),
      headingSelector: '.modal-header',
      bodySelector: '.modal-body',
    }))
  }
}
