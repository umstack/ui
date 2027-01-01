import '@umstack/core/css/popover'
import '@umstack/core/css/swipe-actions'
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
import { cls, SwipeActionsController } from '@umstack/core'
import type { SwipeActionItem, SwipeActionsOptions } from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { SwipeActionItem, SwipeActionsOptions }

@Component({
  selector: 'um-swipe-actions',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <div #rootEl [class]="cls('swipe-actions', class())">
      <div class="swipe-actions-content"><ng-content /></div>
    </div>
  `,
})
export class UmSwipeActions {
  readonly leadingActions = input<readonly SwipeActionItem[] | undefined>(undefined)
  readonly trailingActions = input<readonly SwipeActionItem[] | undefined>(undefined)
  readonly menuLabel = input<string | undefined>(undefined)
  readonly threshold = input<number | undefined>(undefined)
  readonly disabled = input<boolean | undefined>(undefined)
  readonly disableAnimation = input<boolean | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly action = output<{ id: string; action: SwipeActionItem }>()

  protected readonly cls = cls
  private readonly i18n = injectI18n()
  private readonly rootEl = viewChild.required<ElementRef<HTMLDivElement>>('rootEl')
  private readonly options = computed<SwipeActionsOptions>(() => ({
    leadingActions: this.leadingActions(),
    trailingActions: this.trailingActions(),
    menuLabel: this.menuLabel(),
    threshold: this.threshold(),
    disabled: this.disabled(),
    disableAnimation: this.disableAnimation(),
    onAction: (id, action) => this.action.emit({ id, action }),
    i18n: this.i18n(),
  }))
  private controller: SwipeActionsController | undefined

  constructor() {
    afterRenderEffect(() => {
      this.options()
      const root = this.rootEl().nativeElement
      untracked(() => {
        if (this.controller) { this.controller.sync(); return }
        this.controller = new SwipeActionsController(root, () => untracked(this.options))
        this.controller.connect()
      })
    })
    inject(DestroyRef).onDestroy(() => this.controller?.disconnect())
  }
}
