import '@umstack/core/css/auto-hide-header'
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  untracked,
  viewChild,
} from '@angular/core'
import { AutoHideHeaderController, cls, type AutoHideScrollTarget } from '@umstack/core'

export type { AutoHideHeaderOptions, AutoHideScrollTarget } from '@umstack/core'

@Component({
  selector: 'um-auto-hide-header',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <header
      #headerEl
      [class]="cls('auto-hide-header', class())"
      [attr.data-bordered]="bordered() ? '' : null"
      [attr.data-blurred]="blurred() ? '' : null"
    >
      <ng-content />
    </header>
  `,
})
export class UmAutoHideHeader {
  readonly threshold = input<number | undefined>(undefined)
  readonly delta = input<number | undefined>(undefined)
  readonly scrollTarget = input<AutoHideScrollTarget | undefined>(undefined)
  readonly disabled = input(false)
  readonly bordered = input(false)
  readonly blurred = input(false)
  readonly class = input<string | undefined>(undefined)

  readonly hiddenChange = output<boolean>()

  protected readonly cls = cls
  private readonly headerEl = viewChild.required<ElementRef<HTMLElement>>('headerEl')
  private controller: AutoHideHeaderController | undefined

  constructor() {
    afterRenderEffect(() => {
      const node = this.headerEl().nativeElement
      this.threshold()
      this.delta()
      this.scrollTarget()
      this.disabled()
      untracked(() => {
        if (!this.controller) {
          this.controller = new AutoHideHeaderController(() => ({
            threshold: this.threshold(),
            delta: this.delta(),
            scrollTarget: this.scrollTarget(),
            disabled: this.disabled(),
            bordered: this.bordered(),
            blurred: this.blurred(),
            onHiddenChange: hidden => this.hiddenChange.emit(hidden),
          }))
          this.controller.connect(node)
        } else {
          this.controller.sync()
        }
      })
    })
    inject(DestroyRef).onDestroy(() => {
      this.controller?.disconnect()
      this.controller = undefined
    })
  }
}
