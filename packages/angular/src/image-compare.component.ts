import '@umstack/core/css/image-compare'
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
import { cls, ImageCompareController } from '@umstack/core'
import type { ImageCompareLabels, ImageCompareOptions, ImageCompareOrientation } from '@umstack/core'

export type { ImageCompareLabels, ImageCompareOrientation }

@Component({
  selector: 'um-image-compare',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<section #rootEl [class]="cls('image-compare', class())" [attr.aria-label]="label() ?? null"></section>`,
})
export class UmImageCompare {
  readonly beforeSrc = input.required<string>()
  readonly beforeAlt = input.required<string>()
  readonly afterSrc = input.required<string>()
  readonly afterAlt = input.required<string>()
  readonly beforeLabel = input<string | undefined>(undefined)
  readonly afterLabel = input<string | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly position = input<number | undefined>(undefined)
  readonly defaultPosition = input<number | undefined>(undefined)
  readonly step = input<number | undefined>(undefined)
  readonly orientation = input<ImageCompareOrientation | undefined>(undefined)
  readonly disabled = input<boolean | undefined>(undefined)
  readonly readOnly = input<boolean | undefined>(undefined)
  readonly name = input<string | undefined>(undefined)
  readonly labels = input<Partial<ImageCompareLabels> | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly positionChange = output<number>()

  protected readonly cls = cls
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly options = computed<ImageCompareOptions>(() => ({
    beforeSrc: this.beforeSrc(),
    beforeAlt: this.beforeAlt(),
    afterSrc: this.afterSrc(),
    afterAlt: this.afterAlt(),
    beforeLabel: this.beforeLabel(),
    afterLabel: this.afterLabel(),
    label: this.label(),
    position: this.position(),
    defaultPosition: this.defaultPosition(),
    step: this.step(),
    orientation: this.orientation(),
    disabled: this.disabled(),
    readOnly: this.readOnly(),
    name: this.name(),
    labels: this.labels(),
    onPositionChange: position => this.positionChange.emit(position),
  }))
  private controller: ImageCompareController | undefined

  constructor() {
    afterRenderEffect(() => {
      this.options()
      const root = this.rootEl().nativeElement
      untracked(() => {
        if (this.controller) {
          this.controller.sync()
          return
        }
        this.controller = new ImageCompareController(root, () => untracked(this.options))
        this.controller.connect()
      })
    })
    inject(DestroyRef).onDestroy(() => this.controller?.disconnect())
  }
}
