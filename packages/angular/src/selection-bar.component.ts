import '@umstack/core/css/selection-bar'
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
import { cls, SelectionBarController } from '@umstack/core'
import type { SelectionBarAction, SelectionBarOptions } from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { SelectionBarAction, SelectionBarOptions }

@Component({
  selector: 'um-selection-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div #rootEl hidden [class]="cls('selection-bar', class())">
      <div class="selection-bar-slot"><ng-content /></div>
    </div>
  `,
})
export class UmSelectionBar {
  readonly count = input.required<number>()
  readonly total = input<number | undefined>(undefined)
  readonly open = input<boolean | undefined>(undefined)
  readonly placement = input<'bottom' | 'top' | 'inline' | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly formatCount = input<SelectionBarOptions['formatCount']>(undefined)
  readonly clearLabel = input<string | undefined>(undefined)
  readonly selectAllLabel = input<string | undefined>(undefined)
  readonly actions = input<readonly SelectionBarAction[] | undefined>(undefined)
  readonly dismissOnEscape = input<boolean | undefined>(undefined)
  /** Show the "Select all" button while fewer than `total` rows are selected. */
  readonly showSelectAll = input<boolean | undefined>(undefined)
  readonly disableAnimation = input<boolean | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly action = output<{ id: string; action: SelectionBarAction }>()
  readonly clear = output<void>()
  readonly selectAll = output<void>()

  protected readonly cls = cls
  private readonly i18n = injectI18n()
  private readonly rootEl = viewChild.required<ElementRef<HTMLDivElement>>('rootEl')
  private readonly options = computed<SelectionBarOptions>(() => ({
    count: this.count(),
    total: this.total(),
    open: this.open(),
    placement: this.placement(),
    label: this.label(),
    formatCount: this.formatCount(),
    clearLabel: this.clearLabel(),
    selectAllLabel: this.selectAllLabel(),
    actions: this.actions(),
    dismissOnEscape: this.dismissOnEscape(),
    disableAnimation: this.disableAnimation(),
    onAction: (id, action) => this.action.emit({ id, action }),
    onClear: () => this.clear.emit(),
    onSelectAll: this.showSelectAll() ? () => this.selectAll.emit() : undefined,
    i18n: this.i18n(),
  }))
  private controller: SelectionBarController | undefined

  constructor() {
    afterRenderEffect(() => {
      this.options()
      const root = this.rootEl().nativeElement
      untracked(() => {
        if (this.controller) { this.controller.sync(); return }
        this.controller = new SelectionBarController(root, () => untracked(this.options))
        this.controller.connect()
      })
    })
    inject(DestroyRef).onDestroy(() => this.controller?.disconnect())
  }
}
