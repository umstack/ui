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
import { cls, ImageGalleryController } from '@umstack/core'
import type { ImageGalleryItem, ImageGalleryLabels, ImageGalleryOptions } from '@umstack/core'

export type { ImageGalleryItem, ImageGalleryLabels }

@Component({
  selector: 'um-image-gallery',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<section #rootEl [class]="cls('image-gallery', class())" [attr.aria-label]="label() ?? null"></section>`,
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
    onIndexChange: index => this.indexChange.emit(index),
    onOpenChange: open => this.openChange.emit(open),
  }))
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
