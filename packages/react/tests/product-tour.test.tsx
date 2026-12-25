import { StrictMode, act } from 'react'
import type { ComponentType } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { expect, it } from 'vitest'
import { productTourContract } from '../../core/test-support/product-tour-contract.js'
import { FeatureHint, ProductTour } from '../src/product-tour.js'

const mount = <Props extends object>(Component: ComponentType<Props>) => async (host: HTMLElement, initial: Props) => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  const root = createRoot(host)
  const update = (props: Props) => act(async () => root.render(<StrictMode><Component {...props} /></StrictMode>))
  await update(initial)
  return { update, flush: () => act(async () => {}), destroy: () => act(async () => root.unmount()) }
}
productTourContract('React', mount(ProductTour), mount(FeatureHint))

it('renders a hidden card on the server even when open', () => {
  const html = renderToString(<ProductTour open steps={[{ target: 'main', title: 'One' }]} />)
  expect(html).toContain('hidden=""')
  expect(html).not.toContain('One')
})
