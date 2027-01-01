import '@umstack/core/css/popover'
import '@umstack/core/css/confirm-popover'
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
  untracked,
  viewChild,
} from '@angular/core'
import { cls, ConfirmPopoverController } from '@umstack/core'
import type { ConfirmPopoverOptions, PopoverPlacement, SemanticColor } from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { ConfirmPopoverOptions }

@Component({
  selector: 'um-confirm-popover',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <div #rootEl [class]="cls('confirm-popover-root', class())">
      <span class="confirm-popover-trigger"><ng-content /></span>
    </div>
  `,
})
export class UmConfirmPopover {
  readonly open = input<boolean | undefined>(undefined)
  readonly defaultOpen = input<boolean | undefined>(undefined)
  readonly title = input<string | undefined>(undefined)
  readonly description = input<string | undefined>(undefined)
  readonly confirmLabel = input<string | undefined>(undefined)
  readonly cancelLabel = input<string | undefined>(undefined)
  readonly color = input<SemanticColor | undefined>(undefined)
  readonly placement = input<PopoverPlacement | undefined>(undefined)
  readonly showArrow = input<boolean | undefined>(undefined)
  readonly loading = input<boolean | undefined>(undefined)
  readonly disabled = input<boolean | undefined>(undefined)
  readonly failedLabel = input<string | undefined>(undefined)
  /** Runs after `(confirm)`. Return a promise to keep the bubble open and busy until the action is done. */
  readonly confirmAction = input<ConfirmPopoverOptions['onConfirm']>(undefined)
  readonly disableAnimation = input<boolean | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly openChange = output<boolean>()
  readonly confirm = output<void>()
  readonly cancel = output<void>()

  protected readonly cls = cls
  private readonly i18n = injectI18n()
  private readonly rootEl = viewChild.required<ElementRef<HTMLDivElement>>('rootEl')
  private readonly options = computed<ConfirmPopoverOptions>(() => ({
    open: this.open(),
    defaultOpen: this.defaultOpen(),
    title: this.title(),
    description: this.description(),
    confirmLabel: this.confirmLabel(),
    cancelLabel: this.cancelLabel(),
    color: this.color(),
    placement: this.placement(),
    showArrow: this.showArrow(),
    loading: this.loading(),
    disabled: this.disabled(),
    failedLabel: this.failedLabel(),
    disableAnimation: this.disableAnimation(),
    onOpenChange: open => this.openChange.emit(open),
    onConfirm: () => {
      this.confirm.emit()
      return this.confirmAction()?.()
    },
    onCancel: () => this.cancel.emit(),
    i18n: this.i18n(),
  }))
  private controller: ConfirmPopoverController | undefined

  constructor() {
    afterRenderEffect(() => {
      this.options()
      const root = this.rootEl().nativeElement
      untracked(() => {
        if (this.controller) { this.controller.sync(); return }
        this.controller = new ConfirmPopoverController(root, () => untracked(this.options))
        this.controller.connect()
      })
    })
    inject(DestroyRef).onDestroy(() => this.controller?.disconnect())
  }
}
