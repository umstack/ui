import '@umstack/core/css/carousel'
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
import {
  CarouselController,
  carouselNextIcon,
  carouselPauseIcon,
  carouselPlayIcon,
  carouselPreviousIcon,
  carouselStyle,
  cls,
} from '@umstack/core'
import type { CarouselLabels, CarouselOptions } from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { CarouselLabels }

@Component({
  selector: 'um-carousel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <section
      #rootEl
      [class]="cls('carousel', class())"
      [style.--carousel-slides-per-view]="styles()['--carousel-slides-per-view'] ?? null"
      [attr.aria-label]="label()"
      [attr.data-orientation]="orientation() ?? null"
      [attr.data-disable-animation]="disableAnimation() ? '' : null"
    >
      @if (autoplay()) {
        <button type="button" class="carousel-rotation" hidden>
          <svg class="carousel-play" aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path [attr.d]="playIcon" /></svg>
          <svg class="carousel-pause" aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path [attr.d]="pauseIcon" /></svg>
        </button>
      }
      @if (!hideControls()) {
        <button type="button" class="carousel-previous" hidden>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path [attr.d]="previousIcon" /></svg>
        </button>
        <button type="button" class="carousel-next" hidden>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path [attr.d]="nextIcon" /></svg>
        </button>
      }
      <div class="carousel-viewport" role="group"><ng-content /></div>
      @if (!hideIndicators()) {
        <div class="carousel-indicators" role="group" hidden></div>
      }
      <div class="carousel-status" aria-live="polite" aria-atomic="true"></div>
    </section>
  `,
})
export class UmCarousel {
  readonly label = input.required<string>()
  readonly index = input<number | undefined>(undefined)
  readonly defaultIndex = input<number | undefined>(undefined)
  readonly slidesPerView = input<number | undefined>(undefined)
  readonly slidesPerMove = input<number | undefined>(undefined)
  readonly loop = input<boolean | undefined>(undefined)
  readonly orientation = input<'horizontal' | 'vertical' | undefined>(undefined)
  readonly mouseDrag = input<boolean | undefined>(undefined)
  readonly autoplay = input<boolean | undefined>(undefined)
  readonly autoplayInterval = input<number | undefined>(undefined)
  readonly hideControls = input<boolean | undefined>(undefined)
  readonly hideIndicators = input<boolean | undefined>(undefined)
  readonly disableAnimation = input<boolean | undefined>(undefined)
  readonly labels = input<Partial<CarouselLabels> | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly indexChange = output<number>()

  protected readonly cls = cls
  protected readonly playIcon = carouselPlayIcon
  protected readonly pauseIcon = carouselPauseIcon
  protected readonly previousIcon = carouselPreviousIcon
  protected readonly nextIcon = carouselNextIcon
  protected readonly styles = computed(() => carouselStyle({ slidesPerView: this.slidesPerView() }))
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly i18n = injectI18n()
  private readonly options = computed<CarouselOptions>(() => ({
    label: this.label(),
    index: this.index(),
    defaultIndex: this.defaultIndex(),
    slidesPerView: this.slidesPerView(),
    slidesPerMove: this.slidesPerMove(),
    loop: this.loop(),
    orientation: this.orientation(),
    mouseDrag: this.mouseDrag(),
    autoplay: this.autoplay(),
    autoplayInterval: this.autoplayInterval(),
    hideControls: this.hideControls(),
    hideIndicators: this.hideIndicators(),
    labels: this.labels(),
    i18n: this.i18n(),
    onIndexChange: index => this.indexChange.emit(index),
  }))
  private controller: CarouselController | undefined

  constructor() {
    afterRenderEffect(() => {
      this.options()
      this.class()
      const root = this.rootEl().nativeElement
      untracked(() => {
        if (this.controller) {
          this.controller.sync()
          return
        }
        this.controller = new CarouselController(root, () => untracked(this.options))
        this.controller.connect()
      })
    })
    inject(DestroyRef).onDestroy(() => this.controller?.disconnect())
  }
}

@Component({
  selector: 'um-carousel-slide',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'carousel-slide', role: 'group', '[attr.data-label]': 'label() ?? null', '[attr.data-thumbnail]': 'thumbnail() ?? null' },
  template: '<ng-content />',
})
export class UmCarouselSlide {
  readonly label = input<string | undefined>(undefined)
  readonly thumbnail = input<string | undefined>(undefined)
}
