import { ref } from '@remix-run/component'
import type { Handle } from '@remix-run/component'
import { ProductTourController, ProductTourState, cls, featureHintTour, featureHintView, productTourView } from '@umstack/core'
import type { FeatureHintOptions, ProductTourOptions, TourEndDetails, TourStep, TourTarget } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/button'
import '@umstack/core/css/product-tour'

export type { TourEndDetails, TourStep, TourTarget }

export interface ProductTourProps extends ProductTourOptions {
  dir?: 'ltr' | 'rtl' | 'auto'
  class?: string
}

export interface FeatureHintProps extends FeatureHintOptions {
  dir?: 'ltr' | 'rtl' | 'auto'
  class?: string
}

function bindTour(handle: Handle<ProductTourProps> | Handle<FeatureHintProps>, passive: boolean) {
  const state = new ProductTourState(`${handle.id}-tour`)
  let controller: ProductTourController | undefined
  const bind = ref((root: HTMLDivElement, signal) => {
    controller = new ProductTourController(state, root, () => { void handle.update() }, passive)
    controller.connect(signal)
    signal.addEventListener('abort', () => { controller = undefined }, { once: true })
  })
  const commit = (options: ProductTourOptions) => { handle.queueTask(() => { controller?.commit(options) }) }
  return { state, bind, commit }
}

export function ProductTour(handle: Handle<ProductTourProps>) {
  const contextI18n = useI18n(handle)
  const { state, bind, commit } = bindTour(handle, false)
  return () => {
    const resolvedI18n = handle.props.i18n ?? contextI18n()
    const options = { ...handle.props, i18n: resolvedI18n }
    const view = productTourView(state, options)
    commit(options)
    return (
      <div class={cls('product-tour', options.class)} dir={options.dir ?? (resolvedI18n.hasProvider ? resolvedI18n.direction : undefined)} popover="manual" hidden={!view.open} {...(options.disableAnimation ? { 'data-disable-animation': '' } : {})} mix={[bind]}>
        <div class="product-tour-ring" aria-hidden="true" />
        <div class="product-tour-card" role="dialog" tabIndex={-1} aria-labelledby={view.labelledBy} aria-describedby={view.describedBy}>
          <div aria-live="polite" aria-atomic="true">
            <div id={view.progressId} class="product-tour-progress">{view.progress}</div>
            <div id={view.titleId} class="product-tour-title">{view.title}</div>
            <div id={view.contentId} class="product-tour-content" hidden={!view.content}>{view.content}</div>
          </div>
          <div class="product-tour-actions">
            <button type="button" class="btn" data-size="sm" data-variant="light" data-color="default" data-tour-action="skip" hidden={view.last}>{view.skipLabel}</button>
            <button type="button" class="btn" data-size="sm" data-variant="bordered" data-color="default" data-tour-action="previous" hidden={view.first}>{view.previousLabel}</button>
            <button type="button" class="btn" data-size="sm" data-variant="solid" data-color="primary" data-tour-action="next">{view.nextLabel}</button>
          </div>
        </div>
      </div>
    )
  }
}

export function FeatureHint(handle: Handle<FeatureHintProps>) {
  const contextI18n = useI18n(handle)
  const { state, bind, commit } = bindTour(handle, true)
  return () => {
    const resolvedI18n = handle.props.i18n ?? contextI18n()
    const options = { ...handle.props, i18n: resolvedI18n }
    const view = featureHintView(state, options)
    commit(featureHintTour(options))
    return (
      <div class={cls('product-tour', options.class)} dir={options.dir ?? (resolvedI18n.hasProvider ? resolvedI18n.direction : undefined)} popover="manual" hidden={!view.open} {...(options.disableAnimation ? { 'data-disable-animation': '' } : {})} mix={[bind]}>
        <div class="product-tour-card" role="group" aria-labelledby={view.labelledBy} aria-describedby={view.describedBy}>
          <div>
            <div id={view.titleId} class="product-tour-title" hidden={!view.title}>{view.title}</div>
            <div id={view.contentId} class="product-tour-content" hidden={!view.content}>{view.content}</div>
          </div>
          <div class="product-tour-actions">
            <button type="button" class="btn" data-size="sm" data-variant="solid" data-color="primary" data-tour-action="next">{view.nextLabel}</button>
          </div>
        </div>
      </div>
    )
  }
}
