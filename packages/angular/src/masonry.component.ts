import '@umstack/core/css/masonry'
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  untracked,
  viewChild,
} from '@angular/core'
import { MasonryController, cls, masonryStyle } from '@umstack/core'

export type { MasonryOptions } from '@umstack/core'

@Component({
  selector: 'um-masonry',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <div
      #rootEl
      [class]="cls('masonry', class())"
      [attr.data-auto-fit]="autoFit() ? '' : null"
      [style.--masonry-columns]="styles()['--masonry-columns'] ?? null"
      [style.--masonry-min]="styles()['--masonry-min'] ?? null"
      [style.--masonry-gap]="styles()['--masonry-gap'] ?? null"
    >
      <ng-content />
    </div>
  `,
})
export class UmMasonry {
  readonly columns = input<number | undefined>(undefined)
  readonly minItemWidth = input<number | string | undefined>(undefined)
  readonly gap = input<number | string | undefined>(undefined)
  readonly rowUnit = input(1)
  readonly class = input<string | undefined>(undefined)

  protected readonly cls = cls
  protected readonly styles = computed(() =>
    masonryStyle({
      columns: this.columns(),
      minItemWidth: this.minItemWidth(),
      gap: this.gap(),
    }),
  )
  protected readonly autoFit = computed(() => this.styles()['--masonry-min'] !== undefined)

  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private controller: MasonryController | undefined

  constructor() {
    afterRenderEffect(() => {
      const node = this.rootEl().nativeElement
      this.columns()
      this.minItemWidth()
      this.gap()
      this.rowUnit()
      untracked(() => {
        if (!this.controller) {
          this.controller = new MasonryController(() => this.rowUnit())
          this.controller.connect(node)
        } else {
          this.controller.layout()
        }
      })
    })
    inject(DestroyRef).onDestroy(() => {
      this.controller?.disconnect()
      this.controller = undefined
    })
  }
}
