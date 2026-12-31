import '@umstack/core/css/button'
import '@umstack/core/css/product-tour'
import { ProductTourController, ProductTourState, cls, featureHintTour, featureHintView, productTourView } from '@umstack/core'
import type { FeatureHintOptions, ProductTourOptions, TourEndDetails, TourStep, TourTarget } from '@umstack/core'
import { useId, useLayoutEffect, useReducer, useRef, useState } from 'react'
import { useI18n } from './i18n.js'

export type { TourEndDetails, TourStep, TourTarget }

export interface ProductTourProps extends ProductTourOptions {
  dir?: string
  className?: string
}

export interface FeatureHintProps extends FeatureHintOptions {
  dir?: string
  className?: string
}

function useTour(options: ProductTourOptions, passive: boolean) {
  'use no memo'
  const id = useId()
  const [state] = useState(() => new ProductTourState(id))
  const [, render] = useReducer((count: number) => count + 1, 0)
  const ref = useRef<HTMLDivElement>(null)
  const controller = useRef<ProductTourController | null>(null)

  useLayoutEffect(() => {
    const lifecycle = new AbortController()
    const binding = new ProductTourController(state, ref.current!, render, passive)
    binding.connect(lifecycle.signal)
    controller.current = binding
    return () => {
      controller.current = null
      lifecycle.abort()
    }
  }, [state, passive])
  useLayoutEffect(() => { controller.current?.commit(options) })
  return { state, ref }
}

export function ProductTour({ dir, className, ...options }: ProductTourProps) {
  'use no memo'
  const contextI18n = useI18n()
  const resolvedI18n = options.i18n ?? contextI18n
  const resolvedOptions: ProductTourOptions = { ...options, i18n: resolvedI18n }
  const { state, ref } = useTour(resolvedOptions, false)
  const view = productTourView(state, resolvedOptions)
  return (
    <div ref={ref} dir={dir ?? (resolvedI18n.hasProvider ? resolvedI18n.direction : undefined)} className={cls('product-tour', className)} popover="manual" hidden={!view.open} data-disable-animation={options.disableAnimation ? '' : undefined}>
      <div className="product-tour-ring" aria-hidden="true" />
      <div className="product-tour-card" role="dialog" tabIndex={-1} aria-labelledby={view.labelledBy} aria-describedby={view.describedBy}>
        <div aria-live="polite" aria-atomic="true">
          <div id={view.progressId} className="product-tour-progress">{view.progress}</div>
          <div id={view.titleId} className="product-tour-title">{view.title}</div>
          <div id={view.contentId} className="product-tour-content" hidden={!view.content}>{view.content}</div>
        </div>
        <div className="product-tour-actions">
          <button type="button" className="btn" data-size="sm" data-variant="light" data-color="default" data-tour-action="skip" hidden={view.last}>{view.skipLabel}</button>
          <button type="button" className="btn" data-size="sm" data-variant="bordered" data-color="default" data-tour-action="previous" hidden={view.first}>{view.previousLabel}</button>
          <button type="button" className="btn" data-size="sm" data-variant="solid" data-color="primary" data-tour-action="next">{view.nextLabel}</button>
        </div>
      </div>
    </div>
  )
}

export function FeatureHint({ dir, className, ...options }: FeatureHintProps) {
  'use no memo'
  const contextI18n = useI18n()
  const resolvedI18n = options.i18n ?? contextI18n
  const resolvedOptions: FeatureHintOptions = { ...options, i18n: resolvedI18n }
  const { state, ref } = useTour(featureHintTour(resolvedOptions), true)
  const view = featureHintView(state, resolvedOptions)
  return (
    <div ref={ref} dir={dir ?? (resolvedI18n.hasProvider ? resolvedI18n.direction : undefined)} className={cls('product-tour', className)} popover="manual" hidden={!view.open} data-disable-animation={options.disableAnimation ? '' : undefined}>
      <div className="product-tour-card" role="group" aria-labelledby={view.labelledBy} aria-describedby={view.describedBy}>
        <div>
          <div id={view.titleId} className="product-tour-title" hidden={!view.title}>{view.title}</div>
          <div id={view.contentId} className="product-tour-content" hidden={!view.content}>{view.content}</div>
        </div>
        <div className="product-tour-actions">
          <button type="button" className="btn" data-size="sm" data-variant="solid" data-color="primary" data-tour-action="next">{view.nextLabel}</button>
        </div>
      </div>
    </div>
  )
}
