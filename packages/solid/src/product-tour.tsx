import '@umstack/core/css/button'
import '@umstack/core/css/product-tour'
import { ProductTourController, ProductTourState, cls, featureHintTour, featureHintView, productTourView } from '@umstack/core'
import type { FeatureHintOptions, ProductTourOptions, ProductTourView, TourEndDetails, TourStep, TourTarget } from '@umstack/core'
import { createEffect, createMemo, createSignal, createUniqueId, onSettled, untrack } from 'solid-js'
import { useI18n } from './i18n.js'

export type { TourEndDetails, TourStep, TourTarget }

export interface ProductTourProps extends ProductTourOptions {
  class?: string
}

export interface FeatureHintProps extends FeatureHintOptions {
  class?: string
}

function createTour(read: (state: ProductTourState) => { options: ProductTourOptions; view: ProductTourView }, passive: boolean) {
  const state = new ProductTourState(`um-product-tour-${createUniqueId()}`)
  const [version, setVersion] = createSignal(0)
  let root!: HTMLDivElement
  let controller: ProductTourController | undefined
  const current = createMemo(() => {
    version()
    return read(state)
  })
  onSettled(() => {
    const lifecycle = new AbortController()
    controller = new ProductTourController(state, root, () => { setVersion(value => value + 1) }, passive)
    controller.connect(lifecycle.signal)
    controller.commit(untrack(current).options)
    return () => {
      controller = undefined
      lifecycle.abort()
    }
  })
  createEffect(current, ({ options }) => { controller?.commit(options) })
  return { view: () => current().view, setRoot: (node: HTMLDivElement) => { root = node } }
}

export function ProductTour(props: ProductTourProps) {
  const contextI18n = useI18n()
  const i18n = () => props.i18n ?? contextI18n()
  const { view, setRoot } = createTour(state => {
    const options: ProductTourOptions = {
      steps: props.steps,
      open: props.open,
      version: props.version,
      previousLabel: props.previousLabel,
      nextLabel: props.nextLabel,
      doneLabel: props.doneLabel,
      skipLabel: props.skipLabel,
      formatProgress: props.formatProgress,
      disableAnimation: props.disableAnimation,
      i18n: i18n(),
      onOpenChange: open => props.onOpenChange?.(open),
      onStepChange: (index, step) => props.onStepChange?.(index, step),
      onEnd: details => props.onEnd?.(details),
    }
    return { options, view: productTourView(state, options) }
  }, false)
  return (
    <div ref={setRoot} class={cls('product-tour', props.class)} popover="manual" dir={i18n().hasProvider ? i18n().direction : undefined} hidden={!view().open} data-disable-animation={props.disableAnimation ? '' : undefined}>
      <div class="product-tour-ring" aria-hidden="true" />
      <div class="product-tour-card" role="dialog" tabindex={-1} aria-labelledby={view().labelledBy} aria-describedby={view().describedBy}>
        <div aria-live="polite" aria-atomic="true">
          <div id={view().progressId} class="product-tour-progress">{view().progress}</div>
          <div id={view().titleId} class="product-tour-title">{view().title}</div>
          <div id={view().contentId} class="product-tour-content" hidden={!view().content}>{view().content}</div>
        </div>
        <div class="product-tour-actions">
          <button type="button" class="btn" data-size="sm" data-variant="light" data-color="default" data-tour-action="skip" hidden={view().last}>{view().skipLabel}</button>
          <button type="button" class="btn" data-size="sm" data-variant="bordered" data-color="default" data-tour-action="previous" hidden={view().first}>{view().previousLabel}</button>
          <button type="button" class="btn" data-size="sm" data-variant="solid" data-color="primary" data-tour-action="next">{view().nextLabel}</button>
        </div>
      </div>
    </div>
  )
}

export function FeatureHint(props: FeatureHintProps) {
  const contextI18n = useI18n()
  const i18n = () => props.i18n ?? contextI18n()
  const { view, setRoot } = createTour(state => {
    const options: FeatureHintOptions = {
      target: props.target,
      title: props.title,
      content: props.content,
      placement: props.placement,
      open: props.open,
      version: props.version,
      closeLabel: props.closeLabel,
      disableAnimation: props.disableAnimation,
      i18n: i18n(),
      onOpenChange: open => props.onOpenChange?.(open),
      onEnd: details => props.onEnd?.(details),
    }
    return { options: featureHintTour(options), view: featureHintView(state, options) }
  }, true)
  return (
    <div ref={setRoot} class={cls('product-tour', props.class)} popover="manual" dir={i18n().hasProvider ? i18n().direction : undefined} hidden={!view().open} data-disable-animation={props.disableAnimation ? '' : undefined}>
      <div class="product-tour-card" role="group" aria-labelledby={view().labelledBy} aria-describedby={view().describedBy}>
        <div>
          <div id={view().titleId} class="product-tour-title" hidden={!view().title}>{view().title}</div>
          <div id={view().contentId} class="product-tour-content" hidden={!view().content}>{view().content}</div>
        </div>
        <div class="product-tour-actions">
          <button type="button" class="btn" data-size="sm" data-variant="solid" data-color="primary" data-tour-action="next">{view().nextLabel}</button>
        </div>
      </div>
    </div>
  )
}
