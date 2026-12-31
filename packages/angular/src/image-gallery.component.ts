import '@umstack/core/css/image-gallery'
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
import { cls, ImageGalleryController, imageGalleryStyle, imageGalleryView } from '@umstack/core'
import type { ImageGalleryItem, ImageGalleryLabels, ImageGalleryOptions } from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { ImageGalleryItem, ImageGalleryLabels }

@Component({
  selector: 'um-image-gallery',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <section #rootEl [class]="cls('image-gallery', class())" [style]="style()" [attr.aria-label]="view().label">
      @let first = initial();
      <ul class="image-gallery-grid" role="list" [hidden]="first.thumbs.length === 0">
        @for (thumb of first.thumbs; track $index) {
          <li class="image-gallery-item">
            <button type="button" class="image-gallery-thumb" [attr.aria-label]="thumb.name">
              <img
                class="image-gallery-thumb-img"
                loading="lazy"
                decoding="async"
                [attr.src]="thumb.src"
                [attr.alt]="thumb.alt"
                [attr.width]="thumb.width"
                [attr.height]="thumb.height"
              />
              @if (thumb.caption) {
                <span class="image-gallery-thumb-caption">{{ thumb.caption }}</span>
              }
            </button>
          </li>
        }
      </ul>
      @if (first.thumbs.length === 0) {
        <p class="image-gallery-empty">{{ first.empty }}</p>
      }
    </section>
  `,
})
export class UmImageGallery {
  readonly items = input.required<readonly ImageGalleryItem[]>()
  readonly label = input<string | undefined>(undefined)
  readonly columns = input<number | undefined>(undefined)
  readonly index = input<number | undefined>(undefined)
  readonly defaultIndex = input<number | undefined>(undefined)
  readonly open = input<boolean | undefined>(undefined)
  readonly defaultOpen = input<boolean | undefined>(undefined)
  readonly loop = input<boolean | undefined>(undefined)
  readonly zoomable = input<boolean | undefined>(undefined)
  readonly labels = input<Partial<ImageGalleryLabels> | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly indexChange = output<number>()
  readonly openChange = output<boolean>()

  protected readonly cls = cls
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly i18n = injectI18n()
  private readonly options = computed<ImageGalleryOptions>(() => ({
    items: this.items(),
    label: this.label(),
    columns: this.columns(),
    index: this.index(),
    defaultIndex: this.defaultIndex(),
    open: this.open(),
    defaultOpen: this.defaultOpen(),
    loop: this.loop(),
    zoomable: this.zoomable(),
    labels: this.labels(),
    i18n: this.i18n(),
    onIndexChange: index => this.indexChange.emit(index),
    onOpenChange: open => this.openChange.emit(open),
  }))
  protected readonly style = computed(() => imageGalleryStyle(this.options()))
  protected readonly view = computed(() => imageGalleryView(this.options()))
  // The first render only, also on the server. After that the controller owns everything inside the root.
  protected readonly initial = computed(() => untracked(() => this.view()))
  private controller: ImageGalleryController | undefined

  constructor() {
    afterRenderEffect(() => {
      this.options()
      const root = this.rootEl().nativeElement
      untracked(() => {
        if (this.controller) {
          this.controller.sync()
          return
        }
        this.controller = new ImageGalleryController(root, () => untracked(this.options))
        this.controller.connect()
      })
    })
    inject(DestroyRef).onDestroy(() => this.controller?.disconnect())
  }
}
