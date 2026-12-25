import { afterEach, expect, it, vi } from 'vitest'
import type { FeatureHintOptions, ProductTourOptions } from '@umstack/core'
import { productTourContract } from '../../../core/test-support/product-tour-contract.js'
import { UmFeatureHint, UmProductTour } from '../elements/um-product-tour.js'

if (!customElements.get('um-product-tour')) customElements.define('um-product-tour', UmProductTour)
if (!customElements.get('um-feature-hint')) customElements.define('um-feature-hint', UmFeatureHint)

type Options = ProductTourOptions & FeatureHintOptions
const mount = <Element extends UmProductTour | UmFeatureHint>(tag: string, apply: (element: Element, props: Options) => void) =>
  (host: HTMLElement, initial: Options) => {
    const element = document.createElement(tag) as Element
    let props = initial
    const update = (next: Options) => {
      props = next
      if (next.version) element.setAttribute('version', next.version)
      apply(element, next)
      element.open = Boolean(next.open)
    }
    element.addEventListener('um-open-change', event => {
      // The Web owner refuses a change by cancelling it. The contract's refusing owner returns false.
      const answer: unknown = props.onOpenChange?.((event as CustomEvent<{ open: boolean }>).detail.open)
      if (answer === false) event.preventDefault()
    })
    element.addEventListener('um-step-change', event => {
      const { index, step } = (event as CustomEvent).detail
      props.onStepChange?.(index, step)
    })
    element.addEventListener('um-end', event => props.onEnd?.((event as CustomEvent).detail))
    host.append(element)
    update(initial)
    return { update, flush: () => Promise.resolve(), destroy: () => element.remove() }
  }

productTourContract('Web', mount<UmProductTour>('um-product-tour', (tour, props) => {
  tour.steps = props.steps ?? []
  tour.formatProgress = props.formatProgress
  for (const [name, value] of Object.entries({
    'previous-label': props.previousLabel, 'next-label': props.nextLabel, 'done-label': props.doneLabel, 'skip-label': props.skipLabel,
  })) if (value) tour.setAttribute(name, value)
}), mount<UmFeatureHint>('um-feature-hint', (hint, props) => {
  hint.target = props.target
  hint.setAttribute('heading', props.title ?? '')
  hint.setAttribute('content', props.content ?? '')
}))

afterEach(() => { document.body.replaceChildren() })

it('never starts from markup or after it is put back on the page', () => {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, right: 9, bottom: 9, width: 9, height: 9 } as DOMRect)
  document.body.innerHTML = `<h1>Page</h1><um-product-tour open steps='[{"target":"h1","title":"One"},{"title":"broken"}]'></um-product-tour>`
  const tour = document.querySelector<UmProductTour>('um-product-tour')!
  const root = tour.querySelector<HTMLElement>('.product-tour')!
  expect(root.hidden).toBe(true)
  const ended = vi.fn()
  tour.addEventListener('um-end', ended)
  tour.start()
  expect(root.hidden).toBe(false)
  expect(tour.querySelector('.product-tour-progress')!.textContent).toBe('Step 1 of 1')
  tour.remove()
  document.body.append(tour)
  expect(tour.open).toBe(false)
  expect(root.hidden).toBe(true)
  tour.start()
  tour.querySelector<HTMLButtonElement>('[data-tour-action="next"]')!.click()
  expect(tour.open).toBe(false)
  expect(ended).toHaveBeenCalledOnce()
  vi.restoreAllMocks()
})
