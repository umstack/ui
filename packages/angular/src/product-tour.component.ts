import '@umstack/core/css/button'
import '@umstack/core/css/product-tour'
import { afterRenderEffect, ChangeDetectionStrategy, Component, computed, DestroyRef, inject, input, output, signal, untracked, viewChild } from '@angular/core'
import type { ElementRef, Signal } from '@angular/core'
import { ProductTourController, ProductTourState, featureHintTour, featureHintView, productTourView } from '@umstack/core'
import type { FeatureHintOptions, PopoverPlacement, ProductTourOptions, ProductTourView, TourEndDetails, TourStep, TourTarget } from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { TourEndDetails, TourStep, TourTarget }

let nextTourId = 0

/** Call from a component constructor. */
function bindTour(
  root: Signal<ElementRef<HTMLElement>>, passive: boolean,
  read: (state: ProductTourState) => { options: ProductTourOptions; view: ProductTourView },
) {
  const state = new ProductTourState(`um-product-tour-${++nextTourId}`)
  const version = signal(0)
  const current = computed(() => {
    version()
    return read(state)
  })
  const lifecycle = new AbortController()
  let controller: ProductTourController | undefined
  inject(DestroyRef).onDestroy(() => lifecycle.abort())
  afterRenderEffect({
    mixedReadWrite: () => {
      const { options } = current()
      const element = root().nativeElement
      untracked(() => {
        if (!controller) {
          controller = new ProductTourController(state, element, () => version.update(value => value + 1), passive)
          controller.connect(lifecycle.signal)
        }
        controller.commit(options)
      })
    },
  })
  return computed(() => current().view)
}

@Component({
  selector: 'um-product-tour',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <div #root class="product-tour" popover="manual" [attr.dir]="i18n().hasProvider ? i18n().direction : null" [hidden]="!view().open" [attr.data-disable-animation]="disableAnimation() ? '' : null">
      <div class="product-tour-ring" aria-hidden="true"></div>
      <div class="product-tour-card" role="dialog" tabindex="-1" [attr.aria-labelledby]="view().labelledBy" [attr.aria-describedby]="view().describedBy ?? null">
        <div aria-live="polite" aria-atomic="true">
          <div [attr.id]="view().progressId" class="product-tour-progress">{{ view().progress }}</div>
          <div [attr.id]="view().titleId" class="product-tour-title">{{ view().title }}</div>
          <div [attr.id]="view().contentId" class="product-tour-content" [hidden]="!view().content">{{ view().content }}</div>
        </div>
        <div class="product-tour-actions">
          <button type="button" class="btn" data-size="sm" data-variant="light" data-color="default" data-tour-action="skip" [hidden]="view().last">{{ view().skipLabel }}</button>
          <button type="button" class="btn" data-size="sm" data-variant="bordered" data-color="default" data-tour-action="previous" [hidden]="view().first">{{ view().previousLabel }}</button>
          <button type="button" class="btn" data-size="sm" data-variant="solid" data-color="primary" data-tour-action="next">{{ view().nextLabel }}</button>
        </div>
      </div>
    </div>
  `,
})
export class UmProductTour {
  readonly steps = input<readonly TourStep[]>([])
  /** Owned by the application. Use `[(open)]` or handle `(openChange)`. */
  readonly open = input<boolean | undefined>(false)
  readonly version = input<string | undefined>(undefined)
  readonly previousLabel = input<string | undefined>(undefined)
  readonly nextLabel = input<string | undefined>(undefined)
  readonly doneLabel = input<string | undefined>(undefined)
  readonly skipLabel = input<string | undefined>(undefined)
  readonly formatProgress = input<ProductTourOptions['formatProgress']>(undefined)
  readonly disableAnimation = input<boolean | undefined>(false)

  readonly openChange = output<boolean>()
  readonly stepChange = output<{ index: number; step: TourStep }>()
  readonly end = output<TourEndDetails>()

  private readonly root = viewChild.required<ElementRef<HTMLElement>>('root')
  protected readonly i18n = injectI18n()
  protected readonly view = bindTour(this.root, false, state => {
    const options: ProductTourOptions = {
      steps: this.steps(),
      open: this.open(),
      version: this.version(),
      previousLabel: this.previousLabel(),
      nextLabel: this.nextLabel(),
      doneLabel: this.doneLabel(),
      skipLabel: this.skipLabel(),
      formatProgress: this.formatProgress(),
      disableAnimation: this.disableAnimation(),
      i18n: this.i18n(),
      onOpenChange: open => this.openChange.emit(open),
      onStepChange: (index, step) => this.stepChange.emit({ index, step }),
      onEnd: details => this.end.emit(details),
    }
    return { options, view: productTourView(state, options) }
  })
}

@Component({
  selector: 'um-feature-hint',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  // `title` would otherwise also become a native tooltip on the host.
  host: { style: 'display: contents', '[attr.title]': 'null' },
  template: `
    <div #root class="product-tour" popover="manual" [attr.dir]="i18n().hasProvider ? i18n().direction : null" [hidden]="!view().open" [attr.data-disable-animation]="disableAnimation() ? '' : null">
      <div class="product-tour-card" role="group" [attr.aria-labelledby]="view().labelledBy" [attr.aria-describedby]="view().describedBy ?? null">
        <div>
          <div [attr.id]="view().titleId" class="product-tour-title" [hidden]="!view().title">{{ view().title }}</div>
          <div [attr.id]="view().contentId" class="product-tour-content" [hidden]="!view().content">{{ view().content }}</div>
        </div>
        <div class="product-tour-actions">
          <button type="button" class="btn" data-size="sm" data-variant="solid" data-color="primary" data-tour-action="next">{{ view().nextLabel }}</button>
        </div>
      </div>
    </div>
  `,
})
export class UmFeatureHint {
  readonly target = input<TourTarget | undefined>(undefined)
  readonly title = input<string | undefined>(undefined)
  readonly content = input<string | undefined>(undefined)
  readonly placement = input<PopoverPlacement | undefined>(undefined)
  /** Owned by the application. Use `[(open)]` or handle `(openChange)`. */
  readonly open = input<boolean | undefined>(false)
  readonly version = input<string | undefined>(undefined)
  readonly closeLabel = input<string | undefined>(undefined)
  readonly disableAnimation = input<boolean | undefined>(false)

  readonly openChange = output<boolean>()
  readonly end = output<TourEndDetails>()

  private readonly root = viewChild.required<ElementRef<HTMLElement>>('root')
  protected readonly i18n = injectI18n()
  protected readonly view = bindTour(this.root, true, state => {
    const options: FeatureHintOptions = {
      target: this.target(),
      title: this.title(),
      content: this.content(),
      placement: this.placement(),
      open: this.open(),
      version: this.version(),
      closeLabel: this.closeLabel(),
      disableAnimation: this.disableAnimation(),
      i18n: this.i18n(),
      onOpenChange: open => this.openChange.emit(open),
      onEnd: details => this.end.emit(details),
    }
    return { options: featureHintTour(options), view: featureHintView(state, options) }
  })
}
