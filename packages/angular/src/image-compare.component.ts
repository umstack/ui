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
import { cls, ImageCompareController, imageCompareView } from '@umstack/core'
import type { ImageCompareLabels, ImageCompareOptions, ImageCompareOrientation, ImageCompareView } from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { ImageCompareLabels, ImageCompareOrientation }

@Component({
  selector: 'um-image-compare',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <section
      #rootEl
      [class]="cls('image-compare', class())"
      [attr.aria-label]="view().label"
      [attr.data-orientation]="view().orientation"
      [attr.data-disabled]="disabled() ? 'true' : null"
      [attr.data-readonly]="readOnly() ? 'true' : null"
    >
      @let first = initial();
      <div class="image-compare-stage" [style.--image-compare-position]="first.position + '%'">
        <img class="image-compare-after" [attr.src]="first.after.src" [attr.alt]="first.after.alt" />
        <div class="image-compare-before-layer">
          <img class="image-compare-before" [attr.src]="first.before.src" [attr.alt]="first.before.alt" />
        </div>
        @if (first.before.badge) {
          <span class="image-compare-badge image-compare-badge-before" aria-hidden="true">{{ first.before.badge }}</span>
        }
        @if (first.after.badge) {
          <span class="image-compare-badge image-compare-badge-after" aria-hidden="true">{{ first.after.badge }}</span>
        }
        <div class="image-compare-divider" aria-hidden="true"><span class="image-compare-handle"></span></div>
        <input
          class="image-compare-range"
          type="range"
          min="0"
          max="100"
          [attr.step]="first.step"
          [attr.value]="first.position"
          [attr.name]="first.name"
          [attr.disabled]="first.disabled ? '' : null"
          [attr.aria-readonly]="first.readOnly ? 'true' : null"
          [attr.aria-orientation]="first.orientation"
          [attr.aria-label]="first.sliderLabel"
          [attr.aria-valuetext]="first.valueText"
        />
      </div>
    </section>
  `,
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
  private readonly i18n = injectI18n()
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
    i18n: this.i18n(),
    onPositionChange: position => this.positionChange.emit(position),
  }))
  protected readonly view = computed(() => imageCompareView(this.options()))
  // The first render only, also on the server. After that the controller owns everything inside the root.
  protected readonly initial = computed<ImageCompareView & Pick<ImageCompareOptions, 'name' | 'disabled' | 'readOnly'>>(() => untracked(() => ({ ...this.view(), name: this.name(), disabled: this.disabled(), readOnly: this.readOnly() })))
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
