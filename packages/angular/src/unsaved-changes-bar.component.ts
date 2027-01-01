import '@umstack/core/css/unsaved-changes-bar'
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
import { cls, UnsavedChangesBarController } from '@umstack/core'
import type { UnsavedChangesBarOptions } from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { UnsavedChangesBarOptions }

@Component({
  selector: 'um-unsaved-changes-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div #rootEl hidden [class]="cls('unsaved-changes-bar', class())"></div>`,
})
export class UmUnsavedChangesBar {
  readonly dirty = input.required<boolean>()
  readonly saving = input<boolean | undefined>(undefined)
  readonly disabled = input<boolean | undefined>(undefined)
  readonly error = input<string | undefined>(undefined)
  readonly placement = input<'bottom' | 'top' | 'inline' | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly message = input<string | undefined>(undefined)
  readonly saveLabel = input<string | undefined>(undefined)
  readonly savingLabel = input<string | undefined>(undefined)
  readonly discardLabel = input<string | undefined>(undefined)
  readonly hideDiscard = input<boolean | undefined>(undefined)
  readonly savedLabel = input<string | undefined>(undefined)
  readonly failedLabel = input<string | undefined>(undefined)
  /** Runs after `(save)`. Return a promise to keep the bar busy until the changes are saved. */
  readonly saveAction = input<UnsavedChangesBarOptions['onSave']>(undefined)
  readonly disableAnimation = input<boolean | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly save = output<void>()
  readonly discard = output<void>()

  protected readonly cls = cls
  private readonly i18n = injectI18n()
  private readonly rootEl = viewChild.required<ElementRef<HTMLDivElement>>('rootEl')
  private readonly options = computed<UnsavedChangesBarOptions>(() => ({
    dirty: this.dirty(),
    saving: this.saving(),
    disabled: this.disabled(),
    error: this.error(),
    placement: this.placement(),
    label: this.label(),
    message: this.message(),
    saveLabel: this.saveLabel(),
    savingLabel: this.savingLabel(),
    discardLabel: this.discardLabel(),
    hideDiscard: this.hideDiscard(),
    savedLabel: this.savedLabel(),
    failedLabel: this.failedLabel(),
    disableAnimation: this.disableAnimation(),
    onSave: () => {
      this.save.emit()
      return this.saveAction()?.()
    },
    onDiscard: () => this.discard.emit(),
    i18n: this.i18n(),
  }))
  private controller: UnsavedChangesBarController | undefined

  constructor() {
    afterRenderEffect(() => {
      this.options()
      const root = this.rootEl().nativeElement
      untracked(() => {
        if (this.controller) { this.controller.sync(); return }
        this.controller = new UnsavedChangesBarController(root, () => untracked(this.options))
        this.controller.connect()
      })
    })
    inject(DestroyRef).onDestroy(() => this.controller?.disconnect())
  }
}
